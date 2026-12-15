
import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

export const pool = new Pool({
    host: env.db.host,
    port: env.db.port,
    database: env.db.database,
    user: env.db.user,
    password: env.db.password,

    max: env.db.maxConnections,

    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    statement_timeout: 10000,

    ssl: env.db.ssl
        ? { rejectUnauthorized: true }
        : false
});

pool.on("error", (error) => {
    console.error(
        "Unexpected database pool error",
        { code: error.code || "UNKNOWN" }
    );
});

export async function checkDatabaseConnection() {
    const result = await pool.query(
        "SELECT 1 AS connected"
    );

    return result.rows[0].connected === 1;
}

