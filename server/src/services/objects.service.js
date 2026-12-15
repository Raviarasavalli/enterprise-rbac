import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { withTransaction } from "../utils/transaction.js";
import { found } from "../utils/validation.js";

export async function listObjects() {
    const result = await pool.query(`
        SELECT id, code, name, is_active
        FROM rbac.objects
        ORDER BY code
    `);

    return result.rows;
}

export async function createObject(data) {
    return found(
        await pool.query(`
            INSERT INTO rbac.objects (
                code, name
            )
            VALUES ($1, $2)
            RETURNING id, code, name, is_active
        `, [data.code, data.name])
    );
}

export async function listRolePermissions(
    tenantId,
    roleId
) {
    found(
        await pool.query(`
            SELECT id
            FROM rbac.roles
            WHERE tenant_id = $1
              AND id = $2
        `, [tenantId, roleId]),
        "Role not found"
    );

    const result = await pool.query(`
        SELECT
            o.id AS object_id,
            o.code,
            o.name,

            COALESCE(
                rop.can_create, FALSE
            ) AS can_create,

            COALESCE(
                rop.can_read, FALSE
            ) AS can_read,

            COALESCE(
                rop.can_update, FALSE
            ) AS can_update,

            COALESCE(
                rop.can_delete, FALSE
            ) AS can_delete

        FROM rbac.objects o

        LEFT JOIN rbac.role_object_permissions rop
            ON rop.object_id = o.id
           AND rop.role_id = $1
           AND rop.tenant_id = $2

        WHERE o.is_active = TRUE

        ORDER BY o.code
    `, [roleId, tenantId]);

    return result.rows;
}

export async function savePermissions(
    tenantId,
    roleId,
    objectId,
    data
) {
    return withTransaction(async client => {
        const role = found(
            await client.query(`
                SELECT id, code
                FROM rbac.roles
                WHERE id = $1
                  AND tenant_id = $2
                  AND is_active = TRUE
                FOR UPDATE
            `, [roleId, tenantId]),
            "Active role not found"
        );

        const object = found(
            await client.query(`
                SELECT id, code
                FROM rbac.objects
                WHERE id = $1
                  AND is_active = TRUE
                FOR SHARE
            `, [objectId]),
            "Active object not found"
        );

        // Preserve the initial administrator's ability
        // to maintain access-control configuration.
        if (
            role.code === "ADMIN" &&
            ["ROLES", "MASTER_DATA"].includes(object.code) &&
            (
                !data.canCreate ||
                !data.canRead ||
                !data.canUpdate ||
                !data.canDelete
            )
        ) {
            throw new AppError(
                "Protected administrative permissions",
                409
            );
        }

        return found(
            await client.query(`
                INSERT INTO rbac.role_object_permissions (
                    tenant_id,
                    role_id,
                    object_id,
                    can_create,
                    can_read,
                    can_update,
                    can_delete
                )
                VALUES ($1,$2,$3,$4,$5,$6,$7)

                ON CONFLICT (
                    role_id,
                    object_id
                )
                DO UPDATE SET
                    can_create = EXCLUDED.can_create,
                    can_read = EXCLUDED.can_read,
                    can_update = EXCLUDED.can_update,
                    can_delete = EXCLUDED.can_delete

                RETURNING
                    role_id,
                    object_id,
                    can_create,
                    can_read,
                    can_update,
                    can_delete
            `, [
                tenantId,
                roleId,
                objectId,
                data.canCreate,
                data.canRead,
                data.canUpdate,
                data.canDelete
            ])
        );
    });
}

export async function removePermissions(
    tenantId,
    roleId,
    objectId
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

        const object = found(
            await client.query(`
                SELECT id, code
                FROM rbac.objects
                WHERE id = $1
            `, [objectId]),
            "Object not found"
        );

        if (
            role.code === "ADMIN" &&
            ["ROLES", "MASTER_DATA"].includes(object.code)
        ) {
            throw new AppError(
                "Protected administrative permissions",
                409
            );
        }

        found(
            await client.query(`
                DELETE FROM rbac.role_object_permissions
                WHERE tenant_id = $1
                  AND role_id = $2
                  AND object_id = $3
                RETURNING object_id
            `, [tenantId, roleId, objectId]),
            "Permission mapping not found"
        );

        return { roleId, objectId, removed: true };
    });
}