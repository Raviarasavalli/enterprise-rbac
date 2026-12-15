
import { AppError } from "../utils/AppError.js";

import {
    asyncHandler
} from "../utils/asyncHandler.js";

import {
    getObjectPermissions
} from "../services/permission.service.js";

export function requireActiveUser(req, res, next) {
    if (!req.user || !req.auth) {
        throw new AppError(
            "Authentication required",
            401
        );
    }

    if (!req.user.isActive) {
        throw new AppError(
            "Account unavailable",
            401
        );
    }

    next();
}

export function requireRole(...allowedRoles) {
    if (
        allowedRoles.length === 0 ||
        allowedRoles.some(
            role => typeof role !== "string"
        )
    ) {
        throw new Error(
            "At least one valid role is required"
        );
    }

    return function (req, res, next) {
        if (!req.user || !req.auth) {
            throw new AppError(
                "Authentication required",
                401
            );
        }

        const hasRole = req.user.roles.some(
            role => allowedRoles.includes(role)
        );

        if (!hasRole) {
            throw new AppError(
                "Insufficient role privileges",
                403
            );
        }

        next();
    };
}

const actionMap = Object.freeze({
    CREATE: "can_create",
    READ: "can_read",
    UPDATE: "can_update",
    DELETE: "can_delete"
});

export function requirePermission(
    objectCode,
    action
) {
    if (
        typeof objectCode !== "string" ||
        !Object.hasOwn(actionMap, action)
    ) {
        throw new Error(
            "Invalid permission configuration"
        );
    }

    const permissionField = actionMap[action];

    return asyncHandler(
        async (req, res, next) => {
            if (!req.auth || !req.user) {
                throw new AppError(
                    "Authentication required",
                    401
                );
            }

            const permissions =
                await getObjectPermissions({
                    userId: req.auth.userId,
                    tenantId: req.auth.tenantId,
                    objectCode
                });

            if (!permissions[permissionField]) {
                throw new AppError(
                    "Insufficient permissions",
                    403
                );
            }

            next();
        }
    );
}

export function requireCatalogAdmin(req, res, next) {
    if (
        !req.user?.roles.includes("ADMIN") ||
        req.user.clientCode !== "DEMO" ||
        req.user.tenantCode !== "HQ"
    ) {
        throw new AppError(
            "Global catalog administrator required",
            403
        );
    }

    next();
}