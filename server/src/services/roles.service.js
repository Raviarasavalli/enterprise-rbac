import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { withTransaction } from "../utils/transaction.js";
import { found } from "../utils/validation.js";

const systemRoles = new Set([
    "ADMIN", "STAFF", "PUBLIC"
]);

export async function listRoles(tenantId) {
    const result = await pool.query(`
        SELECT id, code, name, is_active
        FROM rbac.roles
        WHERE tenant_id = $1
        ORDER BY name
    `, [tenantId]);

    return result.rows;
}

export async function getRole(tenantId, roleId) {
    const role = found(
        await pool.query(`
            SELECT id, code, name, is_active
            FROM rbac.roles
            WHERE tenant_id = $1
              AND id = $2
        `, [tenantId, roleId]),
        "Role not found"
    );

    const profiles = await pool.query(`
        SELECT p.id, p.code, p.name, p.category_code
        FROM rbac.role_profiles rp
        JOIN rbac.profiles p
            ON p.id = rp.profile_id
           AND p.tenant_id = rp.tenant_id
        WHERE rp.tenant_id = $1
          AND rp.role_id = $2
        ORDER BY p.name
    `, [tenantId, roleId]);

    const permissions = await pool.query(`
        SELECT
            o.code,
            rop.can_create,
            rop.can_read,
            rop.can_update,
            rop.can_delete
        FROM rbac.role_object_permissions rop
        JOIN rbac.objects o
            ON o.id = rop.object_id
        WHERE rop.tenant_id = $1
          AND rop.role_id = $2
    `, [tenantId, roleId]);

    return {
        ...role,
        profiles: profiles.rows,
        permissions: permissions.rows
    };
}

export async function createRole(tenantId, data) {
    return found(
        await pool.query(`
            INSERT INTO rbac.roles (
                tenant_id, code, name
            )
            VALUES ($1, $2, $3)
            RETURNING id, code, name, is_active
        `, [tenantId, data.code, data.name])
    );
}

export async function updateRole(
    tenantId,
    roleId,
    name
) {
    return found(
        await pool.query(`
            UPDATE rbac.roles
            SET name = $1
            WHERE tenant_id = $2
              AND id = $3
            RETURNING id, code, name, is_active
        `, [name, tenantId, roleId]),
        "Role not found"
    );
}

export async function setRoleStatus(
    tenantId,
    roleId,
    isActive
) {
    return withTransaction(async client => {
        const role = found(
            await client.query(`
                SELECT id, code
                FROM rbac.roles
                WHERE tenant_id = $1
                  AND id = $2
                FOR UPDATE
            `, [tenantId, roleId]),
            "Role not found"
        );

        if (
            systemRoles.has(role.code) &&
            !isActive
        ) {
            throw new AppError(
                "System roles cannot be disabled",
                409
            );
        }

        const result = await client.query(`
            UPDATE rbac.roles
            SET is_active = $1
            WHERE tenant_id = $2
              AND id = $3
            RETURNING id, code, name, is_active
        `, [isActive, tenantId, roleId]);

        await client.query(`
            UPDATE rbac.user_sessions s
            SET revoked_at = NOW()
            FROM rbac.user_roles ur
            WHERE ur.user_id = s.user_id
              AND ur.tenant_id = s.tenant_id
              AND ur.role_id = $1
              AND ur.tenant_id = $2
              AND s.revoked_at IS NULL
        `, [roleId, tenantId]);

        return result.rows[0];
    });
}

export async function assignRole(
    auth,
    userId,
    roleId
) {
    if (String(auth.userId) === String(userId)) {
        throw new AppError(
            "Cannot change your own role",
            409
        );
    }

    return withTransaction(async client => {
        found(
            await client.query(`
                SELECT user_id
                FROM rbac.user_tenants
                WHERE user_id = $1
                  AND tenant_id = $2
                  AND is_active = TRUE
                FOR UPDATE
            `, [userId, auth.tenantId]),
            "Active tenant membership not found"
        );

        const role = found(
            await client.query(`
                SELECT id, code
                FROM rbac.roles
                WHERE id = $1
                  AND tenant_id = $2
                  AND is_active = TRUE
                FOR SHARE
            `, [roleId, auth.tenantId]),
            "Active role not found"
        );

        // Replace the previous assignment.
        await client.query(`
            DELETE FROM rbac.user_roles
            WHERE user_id = $1
              AND tenant_id = $2
        `, [userId, auth.tenantId]);

        await client.query(`
            INSERT INTO rbac.user_roles (
                user_id, tenant_id, role_id
            )
            VALUES ($1, $2, $3)
        `, [
            userId,
            auth.tenantId,
            roleId
        ]);

        await client.query(`
            UPDATE rbac.user_sessions
            SET revoked_at = NOW()
            WHERE user_id = $1
              AND tenant_id = $2
              AND revoked_at IS NULL
        `, [userId, auth.tenantId]);

        return {
            userId,
            roleId,
            roleCode: role.code
        };
    });
}

export async function removeRole(auth, userId) {
    if (String(auth.userId) === String(userId)) {
        throw new AppError(
            "Cannot remove your own role",
            409
        );
    }

    return withTransaction(async client => {
        found(
            await client.query(`
                SELECT user_id
                FROM rbac.user_tenants
                WHERE user_id = $1
                  AND tenant_id = $2
                FOR UPDATE
            `, [userId, auth.tenantId]),
            "Tenant membership not found"
        );

        const result = await client.query(`
            DELETE FROM rbac.user_roles
            WHERE user_id = $1
              AND tenant_id = $2
            RETURNING role_id
        `, [userId, auth.tenantId]);

        found(result, "Role assignment not found");

        await client.query(`
            UPDATE rbac.user_sessions
            SET revoked_at = NOW()
            WHERE user_id = $1
              AND tenant_id = $2
              AND revoked_at IS NULL
        `, [userId, auth.tenantId]);

        return { userId, roleRemoved: true };
    });
}