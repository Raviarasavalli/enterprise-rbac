
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

import {
    asyncHandler
} from "../utils/asyncHandler.js";

import {
    verifyAccessToken
} from "../utils/jwt.js";

import {
    findActiveSession
} from "../services/session.service.js";

function extractToken(req) {
    if (env.auth.transport === "cookie") {
        const token =
            req.cookies?.[env.auth.cookieName];

        if (!token || typeof token !== "string") {
            throw new AppError(
                "Authentication required",
                401
            );
        }

        return token;
    }

    const authorization = req.headers.authorization;

    if (typeof authorization !== "string") {
        throw new AppError(
            "Authentication required",
            401
        );
    }

    const match = authorization.match(
        /^Bearer ([^\s]+)$/i
    );

    if (!match) {
        throw new AppError(
            "Invalid authorization header",
            401
        );
    }

    return match[1];
}

export const authenticate = asyncHandler(
    async (req, res, next) => {
        const token = extractToken(req);

        const payload = verifyAccessToken(token);

        const session = await findActiveSession({
            sessionId: payload.sid,
            userId: payload.sub,
            tenantId: payload.tid
        });

        if (!session) {
            throw new AppError(
                "Session expired or invalidated",
                401
            );
        }

        req.auth = {
            userId: session.user_id,
            tenantId: session.tenant_id,
            sessionId: session.session_id,
            expiresAt: session.expires_at
        };

        req.user = {
            id: session.user_id,
            fullName: session.full_name,
            email: session.email,
            isActive: session.is_active,
            tenantId: session.tenant_id,
            tenantCode: session.tenant_code,
            clientCode: session.client_code,
            roles: session.roles
        };

        next();
    }
);
