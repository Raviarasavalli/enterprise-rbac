
import { Router } from "express";

import {
    authenticate
} from "../middleware/auth.middleware.js";

import {
    requireActiveUser,
    requireRole,
    requirePermission
} from "../middleware/authorize.middleware.js";

const router = Router();

router.use(authenticate, requireActiveUser);

router.get(
    "/admin-only",
    requireRole("ADMIN"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Admin role access granted"
        });
    }
);

router.get(
    "/staff-or-admin",
    requireRole("ADMIN", "STAFF"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Staff or Admin access granted"
        });
    }
);

router.get(
    "/users/read",
    requirePermission("USERS", "READ"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "User read permission granted"
        });
    }
);

router.get(
    "/users/create",
    requirePermission("USERS", "CREATE"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "User create permission granted"
        });
    }
);

router.get(
    "/users/update",
    requirePermission("USERS", "UPDATE"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "User update permission granted"
        });
    }
);

router.get(
    "/users/delete",
    requirePermission("USERS", "DELETE"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "User delete permission granted"
        });
    }
);

router.get(
    "/public-reports/read",
    requirePermission("PUBLIC_REPORTS", "READ"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Public reports read permission granted"
        });
    }
);

export default router;
