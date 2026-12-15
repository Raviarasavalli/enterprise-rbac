
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const safeMethods = new Set([
    "GET",
    "HEAD",
    "OPTIONS"
]);

export function protectRequestOrigin(
    req,
    res,
    next
) {
    if (safeMethods.has(req.method)) {
        return next();
    }

    const origin = req.get("Origin");

    if (
        origin &&
        origin !== env.clientOrigin
    ) {
        throw new AppError(
            "Request origin is not allowed",
            403
        );
    }

    if (env.auth.transport === "cookie") {
        const requestedWith = req.get(
            "X-RBAC-Request"
        );

        if (requestedWith !== "1") {
            throw new AppError(
                "Required request header is missing",
                403
            );
        }
    }

    next();
}

export function requireJson(req, res, next) {
    if (!req.is("application/json")) {
        throw new AppError(
            "Content-Type must be application/json",
            415
        );
    }

    next();
}
