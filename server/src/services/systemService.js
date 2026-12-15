import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

export function getHealthStatus() {
    return {
        status: "UP",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString()
    };
}

export async function getDatabaseStatus() {
    try {
        const result = await pool.query(`
            SELECT
                1 AS connected,
                NOW() AS server_time
        `);

        return {
            status: result.rows[0].connected === 1
                ? "CONNECTED"
                : "DISCONNECTED",

            serverTime: result.rows[0].server_time
        };

    } catch (error) {
        console.error("Database check failed", {
            code: error.code || "UNKNOWN"
        });

        throw new AppError(
            "Database connection unavailable",
            503
        );
    }
}