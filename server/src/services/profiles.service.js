import { pool } from "../config/db.js";
import { withTransaction } from "../utils/transaction.js";
import { found } from "../utils/validation.js";

export async function listCategories() {
    const result = await pool.query(`
        SELECT code, name
        FROM rbac.profile_categories
        ORDER BY code
    `);

    return result.rows;
}

export async function createCategory(data) {
    return found(
        await pool.query(`
            INSERT INTO rbac.profile_categories (
                code, name
            )
            VALUES ($1, $2)
            RETURNING code, name
        `, [data.code, data.name])
    );
}

export async function listProfiles(tenantId) {
    const result = await pool.query(`
        SELECT
            p.id,
            p.code,
            p.name,
            p.category_code,
            p.is_active,
            pc.name AS category_name
        FROM rbac.profiles p
        JOIN rbac.profile_categories pc
            ON pc.code = p.category_code
        WHERE p.tenant_id = $1
        ORDER BY p.category_code, p.name
    `, [tenantId]);

    return result.rows;
}

export async function createProfile(tenantId, data) {
    return found(
        await pool.query(`
            INSERT INTO rbac.profiles (
                tenant_id,
                category_code,
                code,
                name
            )
            VALUES ($1, $2, $3, $4)
            RETURNING
                id, code, name,
                category_code, is_active
        `, [
            tenantId,
            data.categoryCode,
            data.code,
            data.name
        ])
    );
}

export async function updateProfile(
    tenantId,
    profileId,
    name
) {
    return found(
        await pool.query(`
            UPDATE rbac.profiles
            SET name = $1
            WHERE tenant_id = $2
              AND id = $3
            RETURNING id, code, name, is_active
        `, [name, tenantId, profileId]),
        "Profile not found"
    );
}

export async function setProfileStatus(
    tenantId,
    profileId,
    isActive
) {
    return found(
        await pool.query(`
            UPDATE rbac.profiles
            SET is_active = $1
            WHERE tenant_id = $2
              AND id = $3
            RETURNING id, code, name, is_active
        `, [isActive, tenantId, profileId]),
        "Profile not found"
    );
}

export async function assignProfile(
    tenantId,
    roleId,
    profileId
) {
    return withTransaction(async client => {
        found(
            await client.query(`
                SELECT id
                FROM rbac.roles
                WHERE id = $1
                  AND tenant_id = $2
                  AND is_active = TRUE
                FOR SHARE
            `, [roleId, tenantId]),
            "Active role not found"
        );

        found(
            await client.query(`
                SELECT id
                FROM rbac.profiles
                WHERE id = $1
                  AND tenant_id = $2
                  AND is_active = TRUE
                FOR SHARE
            `, [profileId, tenantId]),
            "Active profile not found"
        );

        await client.query(`
            INSERT INTO rbac.role_profiles (
                tenant_id, role_id, profile_id
            )
            VALUES ($1, $2, $3)
            ON CONFLICT DO NOTHING
        `, [tenantId, roleId, profileId]);

        return { roleId, profileId };
    });
}

export async function removeProfile(
    tenantId,
    roleId,
    profileId
) {
    found(
        await pool.query(`
            DELETE FROM rbac.role_profiles
            WHERE tenant_id = $1
              AND role_id = $2
              AND profile_id = $3
            RETURNING profile_id
        `, [tenantId, roleId, profileId]),
        "Profile assignment not found"
    );

    return { roleId, profileId, removed: true };
}

export async function getPermissionSummary(
    userId,
    tenantId
) {
    const result = await pool.query(`
        SELECT
            o.code,

            COALESCE(
                BOOL_OR(rop.can_create), FALSE
            ) AS can_create,

            COALESCE(
                BOOL_OR(rop.can_read), FALSE
            ) AS can_read,

            COALESCE(
                BOOL_OR(rop.can_update), FALSE
            ) AS can_update,

            COALESCE(
                BOOL_OR(rop.can_delete), FALSE
            ) AS can_delete

        FROM rbac.user_roles ur

        JOIN rbac.roles r
            ON r.id = ur.role_id
           AND r.tenant_id = ur.tenant_id

        JOIN rbac.role_object_permissions rop
            ON rop.role_id = r.id
           AND rop.tenant_id = r.tenant_id

        JOIN rbac.objects o
            ON o.id = rop.object_id

        JOIN rbac.users u
            ON u.id = ur.user_id

        JOIN rbac.user_tenants ut
            ON ut.user_id = ur.user_id
           AND ut.tenant_id = ur.tenant_id

        WHERE ur.user_id = $1
          AND ur.tenant_id = $2
          AND u.is_active = TRUE
          AND ut.is_active = TRUE
          AND r.is_active = TRUE
          AND o.is_active = TRUE

        GROUP BY o.code

        ORDER BY o.code
    `, [userId, tenantId]);

    return Object.fromEntries(
        result.rows.map(row => [
            row.code,
            {
                create: row.can_create,
                read: row.can_read,
                update: row.can_update,
                delete: row.can_delete
            }
        ])
    );
}