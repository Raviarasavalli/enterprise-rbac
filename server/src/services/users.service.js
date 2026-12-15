import bcrypt from "bcrypt";

import { pool } from "../config/db.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { withTransaction } from "../utils/transaction.js";

import {
    found
} from "../utils/validation.js";

const userSelect = `
    SELECT
        u.id,
        u.full_name,
        u.email,
        u.is_active AS account_active,
        ut.is_active AS membership_active,
        r.id AS role_id,
        r.code AS role_code,
        r.name AS role_name,
        u.created_at
    FROM rbac.users u
    JOIN rbac.user_tenants ut
        ON ut.user_id = u.id
    LEFT JOIN rbac.user_roles ur
        ON ur.user_id = u.id
       AND ur.tenant_id = ut.tenant_id
    LEFT JOIN rbac.roles r
        ON r.id = ur.role_id
       AND r.tenant_id = ur.tenant_id
`;

export async function listUsers(tenantId, options) {
    const { page, limit, search, offset } = options;

    const pattern = `%${search}%`;

    const result = await pool.query(`
        ${userSelect}
        WHERE ut.tenant_id = $1
          AND (
              u.full_name ILIKE $2
              OR u.email ILIKE $2
          )
        ORDER BY u.id DESC
        LIMIT $3 OFFSET $4
    `, [
        tenantId,
        pattern,
        limit,
        offset
    ]);

    const count = await pool.query(`
        SELECT COUNT(*) AS total
        FROM rbac.users u
        JOIN rbac.user_tenants ut
            ON ut.user_id = u.id
        WHERE ut.tenant_id = $1
          AND (
              u.full_name ILIKE $2
              OR u.email ILIKE $2
          )
    `, [
        tenantId,
        pattern
    ]);

    const total = Number(count.rows[0].total);

    return {
        users: result.rows,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
}

export async function getUser(tenantId, userId) {
    const result = await pool.query(`
        ${userSelect}
        WHERE ut.tenant_id = $1
          AND u.id = $2
    `, [
        tenantId,
        userId
    ]);

    return found(result, "User not found");
}

export async function createUser(tenantId, data) {
    const passwordHash = await bcrypt.hash(
        data.password,
        env.bcryptRounds
    );

    return withTransaction(async client => {
        const role = found(
            await client.query(`
                SELECT id, code
                FROM rbac.roles
                WHERE id = $1
                  AND tenant_id = $2
                  AND is_active = TRUE
                FOR SHARE
            `, [data.roleId, tenantId]),
            "Active role not found"
        );

        const user = found(
            await client.query(`
                INSERT INTO rbac.users (
                    full_name,
                    email,
                    password_hash,
                    is_active
                )
                VALUES ($1, $2, $3, TRUE)
                RETURNING
                    id,
                    full_name,
                    email,
                    is_active
            `, [
                data.fullName,
                data.email,
                passwordHash
            ])
        );

        await client.query(`
            INSERT INTO rbac.user_tenants (
                user_id,
                tenant_id
            )
            VALUES ($1, $2)
        `, [user.id, tenantId]);

        await client.query(`
            INSERT INTO rbac.user_roles (
                user_id,
                tenant_id,
                role_id
            )
            VALUES ($1, $2, $3)
        `, [
            user.id,
            tenantId,
            role.id
        ]);

        return {
            ...user,
            role_code: role.code
        };
    });
}

export async function updateUser(
    auth,
    userId,
    fullName
) {
    return withTransaction(async client => {
        const target = found(
            await client.query(`
                SELECT
                    u.id,
                    r.code AS role_code
                FROM rbac.users u
                JOIN rbac.user_tenants ut
                    ON ut.user_id = u.id
                LEFT JOIN rbac.user_roles ur
                    ON ur.user_id = u.id
                   AND ur.tenant_id = ut.tenant_id
                LEFT JOIN rbac.roles r
                    ON r.id = ur.role_id
                WHERE u.id = $1
                  AND ut.tenant_id = $2
                FOR UPDATE OF u
            `, [userId, auth.tenantId]),
            "User not found"
        );

        // Prevent ordinary users from editing Admin accounts.
        if (
            target.role_code === "ADMIN" &&
            !auth.roles.includes("ADMIN")
        ) {
            throw new AppError(
                "Cannot modify administrator accounts",
                403
            );
        }

        // A global profile change must not affect
        // accounts shared with other tenants.
        const membership = await client.query(`
            SELECT 1
            FROM rbac.user_tenants
            WHERE user_id = $1
              AND tenant_id <> $2
            LIMIT 1
        `, [userId, auth.tenantId]);

        if (membership.rowCount > 0) {
            throw new AppError(
                "Shared account requires global profile management",
                409
            );
        }

        return found(
            await client.query(`
                UPDATE rbac.users
                SET full_name = $1
                WHERE id = $2
                RETURNING id, full_name, email
            `, [fullName, userId])
        );
    });
}

export async function setUserStatus(
    auth,
    userId,
    isActive
) {
    if (String(auth.userId) === String(userId)) {
        throw new AppError(
            "Cannot change your own membership status",
            409
        );
    }

    return withTransaction(async client => {
        const result = await client.query(`
            UPDATE rbac.user_tenants
            SET is_active = $1
            WHERE user_id = $2
              AND tenant_id = $3
            RETURNING
                user_id,
                tenant_id,
                is_active
        `, [
            isActive,
            userId,
            auth.tenantId
        ]);

        const membership = found(
            result,
            "User membership not found"
        );

        // Revoke existing sessions on status changes.
        await client.query(`
            UPDATE rbac.user_sessions
            SET revoked_at = NOW()
            WHERE user_id = $1
              AND tenant_id = $2
              AND revoked_at IS NULL
        `, [userId, auth.tenantId]);

        return membership;
    });
}