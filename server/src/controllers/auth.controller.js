
import { env } from "../config/env.js";

import {
    registerUser,
    loginUser
} from "../services/auth.service.js";

import {
    revokeSession
} from "../services/session.service.js";

import {
    setAuthCookie,
    clearAuthCookie
} from "../utils/authCookie.js";

export async function register(req, res) {
    const user = await registerUser(
        req.validatedBody
    );

    return res.status(201).json({
        success: true,
        message: "Registration successful",
        data: user
    });
}

export async function login(req, res) {
    const result = await loginUser(
        req.validatedBody
    );

    const data = {
        user: result.user,
        expiresAt: result.expiresAt
    };

    if (env.auth.transport === "cookie") {
        setAuthCookie(
            res,
            result.token,
            result.expiresAt
        );
    } else {
        data.accessToken = result.token;
        data.tokenType = "Bearer";
    }

    return res.status(200).json({
        success: true,
        message: "Login successful",
        data
    });
}

export function me(req, res) {
    return res.status(200).json({
        success: true,
        message: "Current user retrieved successfully",
        data: {
            id: req.user.id,
            fullName: req.user.fullName,
            email: req.user.email,
            isActive: req.user.isActive,
            tenantId: req.user.tenantId,
            tenantCode: req.user.tenantCode,
            clientCode: req.user.clientCode,
            roles: req.user.roles
        }
    });
}

export async function logout(req, res) {
    await revokeSession({
        sessionId: req.auth.sessionId,
        userId: req.auth.userId,
        tenantId: req.auth.tenantId
    });

    if (env.auth.transport === "cookie") {
        clearAuthCookie(res);
    }

    return res.status(200).json({
        success: true,
        message: "Logout successful"
    });
}
