import { env } from "../config/env.js";

function cookieOptions() {
    return {
        httpOnly: true,
        secure: env.auth.cookieSecure,
        sameSite: "lax",
        path: "/api"
    };
}

export function setAuthCookie(
    res,
    token,
    expiresAt
) {
    const remainingTime = Math.max(
        0,
        new Date(expiresAt).getTime() - Date.now()
    );

    res.cookie(
        env.auth.cookieName,
        token,
        {
            ...cookieOptions(),
            maxAge: remainingTime
        }
    );
}

export function clearAuthCookie(res) {
    res.clearCookie(
        env.auth.cookieName,
        cookieOptions()
    );
}