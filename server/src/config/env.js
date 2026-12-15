
import dotenv from "dotenv";

dotenv.config();

const requiredVariables = [
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_USER",
    "DB_PASSWORD",
    "CLIENT_ORIGIN"
];

for (const variable of requiredVariables) {
    if (!process.env[variable]) {
        throw new Error(
            `Missing environment variable: ${variable}`
        );
    }
}

function readInteger(name, fallback, min, max) {
    const value = Number(process.env[name] ?? fallback);

    if (
        !Number.isInteger(value) ||
        value < min ||
        value > max
    ) {
        throw new Error(
            `Invalid numeric environment variable: ${name}`
        );
    }

    return value;
}

const nodeEnv = process.env.NODE_ENV || "development";

if (!["development", "test", "production"].includes(nodeEnv)) {
    throw new Error("Invalid NODE_ENV");
}

const sslValue = process.env.DB_SSL || "false";

if (!["true", "false"].includes(sslValue)) {
    throw new Error("DB_SSL must be true or false");
}

export const env = Object.freeze({
    nodeEnv,

    port: readInteger("PORT", 5000, 1, 65535),

    db: Object.freeze({
        host: process.env.DB_HOST,
        port: readInteger("DB_PORT", 5432, 1, 65535),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: sslValue === "true",
        maxConnections: readInteger(
            "DB_POOL_MAX", 10, 1, 100
        )
    }),

    clientOrigin: process.env.CLIENT_ORIGIN
});
