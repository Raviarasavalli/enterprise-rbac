
import dotenv from "dotenv";

dotenv.config();

const requiredVariables = [
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_USER",
    "DB_PASSWORD",
    "CLIENT_ORIGIN",
    "JWT_SECRET"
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

function readBoolean(name, fallback) {
    const value = process.env[name] ?? String(fallback);

    if (!["true", "false"].includes(value)) {
        throw new Error(
            `${name} must be true or false`
        );
    }

    return value === "true";
}

const nodeEnv = process.env.NODE_ENV || "development";

if (!["development", "test", "production"].includes(nodeEnv)) {
    throw new Error("Invalid NODE_ENV");
}

const jwtSecret = process.env.JWT_SECRET;

if (
    jwtSecret.length < 64 ||
    jwtSecret.startsWith("replace_")
) {
    throw new Error(
        "JWT_SECRET must contain a strong generated secret"
    );
}

const authTransport =
    process.env.AUTH_TRANSPORT || "cookie";

if (!["cookie", "bearer"].includes(authTransport)) {
    throw new Error(
        "AUTH_TRANSPORT must be cookie or bearer"
    );
}

const cookieSecure = readBoolean(
    "COOKIE_SECURE",
    nodeEnv === "production"
);

if (
    nodeEnv === "production" &&
    authTransport === "cookie" &&
    !cookieSecure
) {
    throw new Error(
        "Secure cookies are required in production"
    );
}

const clientOrigin = process.env.CLIENT_ORIGIN;

try {
    const parsed = new URL(clientOrigin);

    if (
        parsed.origin !== clientOrigin ||
        !["http:", "https:"].includes(parsed.protocol)
    ) {
        throw new Error();
    }
} catch {
    throw new Error("Invalid CLIENT_ORIGIN");
}

export const env = Object.freeze({
    nodeEnv,

    port: readInteger("PORT", 5000, 1, 65535),

    clientOrigin,

    db: Object.freeze({
        host: process.env.DB_HOST,
        port: readInteger("DB_PORT", 5432, 1, 65535),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: readBoolean("DB_SSL", false),
        maxConnections: readInteger(
            "DB_POOL_MAX", 10, 1, 100
        )
    }),

    jwt: Object.freeze({
        secret: jwtSecret,

        issuer:
            process.env.JWT_ISSUER ||
            "enterprise-rbac",

        audience:
            process.env.JWT_AUDIENCE ||
            "enterprise-rbac-client",

        expiresInSeconds: readInteger(
            "JWT_EXPIRES_IN_SECONDS",
            900,
            1,
            3600
        )
    }),

    bcryptRounds: readInteger(
        "BCRYPT_ROUNDS", 12, 10, 15
    ),

    auth: Object.freeze({
        transport: authTransport,

        cookieName:
            process.env.AUTH_COOKIE_NAME ||
            "rbac_access_token",

        cookieSecure
    }),

    registration: Object.freeze({
        enabled: readBoolean(
            "PUBLIC_REGISTRATION_ENABLED",
            false
        ),

        clientCode:
            process.env.REGISTRATION_CLIENT_CODE ||
            "DEMO",

        tenantCode:
            process.env.REGISTRATION_TENANT_CODE ||
            "HQ"
    })
});
