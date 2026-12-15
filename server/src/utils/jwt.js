
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { AppError } from "./AppError.js";

export function generateAccessToken({
    userId,
    tenantId,
    sessionId,
    expiresAt
}) {
    const expiration = Math.floor(
        new Date(expiresAt).getTime() / 1000
    );

    return jwt.sign(
        {
            tid: String(tenantId),
            sid: String(sessionId),
            exp: expiration
        },

        env.jwt.secret,

        {
            algorithm: "HS256",
            subject: String(userId),
            issuer: env.jwt.issuer,
            audience: env.jwt.audience
        }
    );
}

function isValidDatabaseId(value) {
    if (
        typeof value !== "string" ||
        !/^[1-9]\d{0,18}$/.test(value)
    ) {
        return false;
    }

    return BigInt(value) <= 9223372036854775807n;
}

export function verifyAccessToken(token) {
    let payload;

    try {
        payload = jwt.verify(
            token,
            env.jwt.secret,
            {
                algorithms: ["HS256"],
                issuer: env.jwt.issuer,
                audience: env.jwt.audience
            }
        );

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            throw new AppError(
                "Access token expired",
                401
            );
        }

        throw new AppError(
            "Invalid access token",
            401
        );
    }

    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
        typeof payload !== "object" ||
        !isValidDatabaseId(payload.sub) ||
        !isValidDatabaseId(payload.tid) ||
        typeof payload.sid !== "string" ||
        !uuidPattern.test(payload.sid) ||
        !Number.isInteger(payload.exp)
    ) {
        throw new AppError(
            "Invalid access token",
            401
        );
    }

    return payload;
}
