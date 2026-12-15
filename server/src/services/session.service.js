
import { pool } from "../config/db.js";
import { env } from "../config/env.js";

export async function createSession({
    userId,
    tenantId
}) {
    const result = await pool.query(`
        INSERT INTO rbac.user_sessions (
            user_id,
            tenant_id,
            expires_at
        )
        VALUES (
            $1,
            $2,
            NOW() + ($3::INTEGER * INTERVAL '1 second')
        )
        RETURNING
            id,
            expires_at
    `, [
        userId,
        tenantId,
        env.jwt.expiresInSeconds
    ]);

    return result.rows[0];
}

export async function findActiveSession({
    sessionId,
    userId,
    tenantId
}) {
    const result = await pool.query(`
        SELECT
            s.id AS session_id,
            s.user_id,
            s.tenant_id,
            s.expires_at,

            u.full_name,
            u.email,
            u.is_active,

            t.code AS tenant_code,
            c.code AS client_code,

            ARRAY_AGG(
                DISTINCT r.code ORDER BY r.code
            ) AS roles

        FROM rbac.user_sessions s

        JOIN rbac.users u
            ON u.id = s.user_id

        JOIN rbac.user_tenants ut
            ON ut.user_id = s.user_id
           AND ut.tenant_id = s.tenant_id

        JOIN rbac.tenants t
            ON t.id = s.tenant_id

        JOIN rbac.clients c
            ON c.id = t.client_id

        JOIN rbac.user_roles ur
            ON ur.user_id = s.user_id
           AND ur.tenant_id = s.tenant_id

        JOIN rbac.roles r
            ON r.id = ur.role_id
           AND r.tenant_id = ur.tenant_id

        WHERE s.id = $1
          AND s.user_id = $2
          AND s.tenant_id = $3

          AND s.revoked_at IS NULL
          AND s.expires_at > NOW()

          AND u.is_active = TRUE
          AND ut.is_active = TRUE
          AND t.is_active = TRUE
          AND c.is_active = TRUE
          AND r.is_active = TRUE

        GROUP BY
            s.id,
            s.user_id,
            s.tenant_id,
            s.expires_at,
            u.full_name,
            u.email,
            u.is_active,
            t.code,
            c.code
    `, [
        sessionId,
        userId,
        tenantId
    ]);

    return result.rows[0] || null;
}

export async function revokeSession({
    sessionId,
    userId,
    tenantId
}) {
    const result = await pool.query(`
        UPDATE rbac.user_sessions
        SET revoked_at = NOW()
        WHERE id = $1
          AND user_id = $2
          AND tenant_id = $3
          AND revoked_at IS NULL
        RETURNING id
    `, [
        sessionId,
        userId,
        tenantId
    ]);

    return result.rowCount === 1;
}
