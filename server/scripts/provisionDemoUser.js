
import pg from "pg";
import bcrypt from "bcrypt";

import { env } from "../src/config/env.js";

const { Client } = pg;

const allowedAccounts = new Set([
    "admin@example.com",
    "staff@example.com",
    "public@example.com"
]);

async function provisionDemoUser() {
    if (env.nodeEnv !== "development") {
        throw new Error(
            "Demo provisioning is allowed only in development"
        );
    }

    const email = (
        process.env.DEMO_USER_EMAIL || ""
    ).trim().toLowerCase();

    const password = process.env.DEMO_USER_PASSWORD;

    const ownerPassword =
        process.env.DB_OWNER_PASSWORD;

    if (!allowedAccounts.has(email)) {
        throw new Error(
            "Select one of the three demo accounts"
        );
    }

    if (
        typeof password !== "string" ||
        password.length < 12 ||
        Buffer.byteLength(password, "utf8") > 72 ||
        password.trim().length === 0
    ) {
        throw new Error(
            "Provide a valid demo account password"
        );
    }

    if (!ownerPassword) {
        throw new Error(
            "DB_OWNER_PASSWORD is required"
        );
    }

    const client = new Client({
        host: env.db.host,
        port: env.db.port,
        database: env.db.database,

        user: "rbac_owner",
        password: ownerPassword,

        ssl: env.db.ssl
            ? { rejectUnauthorized: true }
            : false,

        connectionTimeoutMillis: 5000
    });

    try {
        await client.connect();

        const passwordHash = await bcrypt.hash(
            password,
            env.bcryptRounds
        );

        await client.query("BEGIN");

        const result = await client.query(`
            UPDATE rbac.users
            SET
                password_hash = $1,
                is_active = TRUE
            WHERE email = $2
            RETURNING id, email
        `, [
            passwordHash,
            email
        ]);

        if (result.rowCount !== 1) {
            throw new Error(
                "Demo account was not found"
            );
        }

        // Revoke old sessions after changing password.
        await client.query(`
            UPDATE rbac.user_sessions
            SET revoked_at = NOW()
            WHERE user_id = $1
              AND revoked_at IS NULL
        `, [result.rows[0].id]);

        await client.query("COMMIT");

        console.log(
            `Demo account configured: ${email}`
        );

    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch {
            // Connection may not be available.
        }

        throw error;

    } finally {
        await client.end();
    }
}

provisionDemoUser().catch((error) => {
    console.error(
        "Demo account provisioning failed",
        { code: error.code || "CHECK_CONFIGURATION" }
    );

    process.exitCode = 1;
});
