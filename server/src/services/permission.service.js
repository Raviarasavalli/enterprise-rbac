
import { pool } from "../config/db.js";

export async function getObjectPermissions({
    userId,
    tenantId,
    objectCode
}) {
    const result = await pool.query(`
        SELECT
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

        JOIN rbac.users u
            ON u.id = ur.user_id

        JOIN rbac.user_tenants ut
            ON ut.user_id = ur.user_id
           AND ut.tenant_id = ur.tenant_id

        JOIN rbac.roles r
            ON r.id = ur.role_id
           AND r.tenant_id = ur.tenant_id

        JOIN rbac.role_object_permissions rop
            ON rop.role_id = r.id
           AND rop.tenant_id = r.tenant_id

        JOIN rbac.objects o
            ON o.id = rop.object_id

        JOIN rbac.tenants t
            ON t.id = ur.tenant_id

        JOIN rbac.clients c
            ON c.id = t.client_id

        WHERE ur.user_id = $1
          AND ur.tenant_id = $2
          AND o.code = $3

          AND u.is_active = TRUE
          AND ut.is_active = TRUE
          AND r.is_active = TRUE
          AND o.is_active = TRUE
          AND t.is_active = TRUE
          AND c.is_active = TRUE
    `, [
        userId,
        tenantId,
        objectCode
    ]);

    return result.rows[0];
}

export async function getPermissionSummary(userId, tenantId) {

  const result = await pool.query(

    `

    SELECT

      o.code,

      BOOL_OR(rop.can_create) AS can_create,

      BOOL_OR(rop.can_read) AS can_read,

      BOOL_OR(rop.can_update) AS can_update,

      BOOL_OR(rop.can_delete) AS can_delete
 
    FROM rbac.user_roles ur
 
    JOIN rbac.users u

      ON u.id = ur.user_id
 
    JOIN rbac.user_tenants ut

      ON ut.user_id = ur.user_id

      AND ut.tenant_id = ur.tenant_id
 
    JOIN rbac.roles r

      ON r.id = ur.role_id

      AND r.tenant_id = ur.tenant_id
 
    JOIN rbac.role_object_permissions rop

      ON rop.role_id = r.id

      AND rop.tenant_id = ur.tenant_id
 
    JOIN rbac.objects o

      ON o.id = rop.object_id
 
    JOIN rbac.tenants t

      ON t.id = ur.tenant_id
 
    JOIN rbac.clients c

      ON c.id = t.client_id
 
    WHERE ur.user_id = $1

      AND ur.tenant_id = $2

      AND u.is_active = TRUE

      AND ut.is_active = TRUE

      AND r.is_active = TRUE

      AND o.is_active = TRUE

      AND t.is_active = TRUE

      AND c.is_active = TRUE
 
    GROUP BY o.code

    `,

    [userId, tenantId]

  );
 
  return Object.fromEntries(

    result.rows.map((row) => [

      row.code,

      {

        create: row.can_create,

        read: row.can_read,

        update: row.can_update,

        delete: row.can_delete,

      },

    ])

  );

}
 