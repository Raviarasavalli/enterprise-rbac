
import app from "./app.js";
import { env } from "./config/env.js";

import {
    pool,
    checkDatabaseConnection
} from "./config/db.js";

let server;
let shuttingDown = false;

async function startServer() {
    try {
        const connected =
            await checkDatabaseConnection();

        if (!connected) {
            throw new Error(
                "Database connection check failed"
            );
        }

        console.log("PostgreSQL connected successfully");

        const host = env.nodeEnv === "production"
            ? "0.0.0.0"
            : "127.0.0.1";

        server = app.listen(env.port, host, () => {
            console.log(
                `Server running at http://${host}:${env.port}`
            );

            console.log(
                `Environment: ${env.nodeEnv}`
            );
        });

        server.on("error", (error) => {
            console.error("HTTP server error", {
                code: error.code || "UNKNOWN"
            });

            shutdown("SERVER_ERROR", 1);
        });

    } catch (error) {
        console.error("Application startup failed", {
            code: error.code || "UNKNOWN"
        });

        await pool.end();

        process.exitCode = 1;
    }
}

async function shutdown(signal, exitCode = 0) {
    if (shuttingDown) {
        return;
    }

    shuttingDown = true;

    console.log(`Shutdown requested: ${signal}`);

    const forceExit = setTimeout(() => {
        process.exit(1);
    }, 10000);

    forceExit.unref();

    try {
        if (server && server.listening) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve();
                    }
                });
            });
        }

        await pool.end();

        console.log("Server and database pool closed");

        process.exitCode = exitCode;

    } catch {
        console.error("Graceful shutdown failed");

        process.exitCode = 1;

    } finally {
        clearTimeout(forceExit);
    }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
