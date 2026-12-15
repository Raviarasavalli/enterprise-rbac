
import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";

import { pool } from "../config/db.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

import {
    createSession
} from "./session.service.js";

import {
    generateAccessToken
} from "../utils/jwt.js";

// Used to reduce obvious timing differences when
// a login email does not exist.
const dummyHash = bcrypt.hashSync(
    randomBytes(32).toString("hex"),
    env.bcryptRounds
);

export async function registerUser(data) {
    if (!env.registration.enabled) {
        throw new AppError(
            "Public registration is disabled",
            403
        );
    }

    const { fullName, email, password } = data;

    const passwordHash = await bcrypt.hash(
        password,
        env.bcryptRounds
    );

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Find the configured active tenant
        // and its active Public role.
        const roleResult = await client.query(`
            SELECT
                t.id AS tenant_id,
                r.id AS role_id,
                r.code AS role_code
            FROM rbac.clients c
            JOIN rbac.tenants t
                ON t.client_id = c.id
            JOIN rbac.roles r
                ON r.tenant_id = t.id
            WHERE c.code = $1
              AND t.code = $2
              AND r.code = 'PUBLIC'
              AND c.is_active = TRUE
              AND t.is_active = TRUE
              AND r.is_active = TRUE
        `, [
            env.registration.clientCode,
            env.registration.tenantCode
        ]);

        if (roleResult.rowCount !== 1) {
            throw new AppError(
                "Registration is temporarily unavailable",
                503
            );
        }

        const role = roleResult.rows[0];

        // Create user. The UNIQUE constraint prevents
        // duplicate accounts, including concurrent requests.
        const userResult = await client.query(`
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
                is_active,
                created_at
        `, [
            fullName,
            email,
            passwordHash
        ]);

        const user = userResult.rows[0];

        // Create tenant membership.
        await client.query(`
            INSERT INTO rbac.user_tenants (
                user_id,
                tenant_id
            )
            VALUES ($1, $2)
        `, [
            user.id,
            role.tenant_id
        ]);

        // Assign only the configured Public role.
        await client.query(`
            INSERT INTO rbac.user_roles (
                user_id,
                tenant_id,
                role_id
            )
            VALUES ($1, $2, $3)
        `, [
            user.id,
            role.tenant_id,
            role.role_id
        ]);

        await client.query("COMMIT");

        return {
            id: user.id,
            fullName: user.full_name,
            email: user.email,
            isActive: user.is_active,
            tenantId: role.tenant_id,
            roles: [role.role_code],
            createdAt: user.created_at
        };

    } catch (error) {
        await client.query("ROLLBACK");

        if (
            error.code === "23505" &&
            error.constraint === "users_email_key"
        ) {
            throw new AppError(
                "An account with this email already exists",
                409
            );
        }

        throw error;

    } finally {
        client.release();
    }
}

export async function loginUser(data) {
    const {
        email,
        password,
        clientCode,
        tenantCode
    } = data;

    // Retrieve only the information required
    // for credential verification.
    const userResult = await pool.query(`
        SELECT
            id,
            full_name,
            email,
            password_hash,
            is_active
        FROM rbac.users
        WHERE email = $1
        LIMIT 1
    `, [email]);

    const user = userResult.rows[0];

    // Inactive seed accounts have a placeholder,
    // not a valid bcrypt password hash.
    const hasValidHash =
        user &&
        /^\$2[ab]\$\d{2}\$[./A-Za-z0-9]{53}$/
            .test(user.password_hash);

    const hashToCompare = hasValidHash
        ? user.password_hash
        : dummyHash;

    const passwordMatches = await bcrypt.compare(
        password,
        hashToCompare
    );

    if (
        !user ||
        !hasValidHash ||
        !passwordMatches ||
        !user.is_active
    ) {
        throw new AppError(
            "Invalid credentials or account unavailable",
            401
        );
    }

    // Find the user's active tenant membership
    // and assigned active roles.
    const accessResult = await pool.query(`
        SELECT
            t.id AS tenant_id,
            t.code AS tenant_code,
            c.code AS client_code,
            ARRAY_AGG(
                DISTINCT r.code ORDER BY r.code
            ) AS roles
        FROM rbac.user_tenants ut
        JOIN rbac.tenants t
            ON t.id = ut.tenant_id
        JOIN rbac.clients c
            ON c.id = t.client_id
        JOIN rbac.user_roles ur
            ON ur.user_id = ut.user_id
           AND ur.tenant_id = ut.tenant_id
        JOIN rbac.roles r
            ON r.id = ur.role_id
           AND r.tenant_id = ur.tenant_id
        WHERE ut.user_id = $1
          AND c.code = $2
          AND t.code = $3
          AND ut.is_active = TRUE
          AND t.is_active = TRUE
          AND c.is_active = TRUE
          AND r.is_active = TRUE
        GROUP BY t.id, t.code, c.code
    `, [
        user.id,
        clientCode,
        tenantCode
    ]);

    if (accessResult.rowCount !== 1) {
        throw new AppError(
            "Invalid credentials or account unavailable",
            401
        );
    }

    const access = accessResult.rows[0];

    const session = await createSession({
        userId: user.id,
        tenantId: access.tenant_id
    });

    const token = generateAccessToken({
        userId: user.id,
        tenantId: access.tenant_id,
        sessionId: session.id,
        expiresAt: session.expires_at
    });

    return {
        token,

        expiresAt: session.expires_at,

        user: {
            id: user.id,
            fullName: user.full_name,
            email: user.email,
            isActive: user.is_active,
            tenantId: access.tenant_id,
            tenantCode: access.tenant_code,
            clientCode: access.client_code,
            roles: access.roles
        }
    };
}
