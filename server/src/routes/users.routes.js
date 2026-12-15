import { Router } from "express";

import * as controller
    from "../controllers/users.controller.js";

import {
    authenticate
} from "../middleware/auth.middleware.js";

import {
    requireActiveUser,
    requireRole,
    requirePermission
} from "../middleware/authorize.middleware.js";

import {
    asyncHandler
} from "../utils/asyncHandler.js";

const router = Router();

router.use(authenticate, requireActiveUser);

router.get(
    "/",
    requirePermission("USERS", "READ"),
    asyncHandler(controller.list)
);

router.get(
    "/:id",
    requirePermission("USERS", "READ"),
    asyncHandler(controller.get)
);

router.post(
    "/",
    requireRole("ADMIN"),
    requirePermission("USERS", "CREATE"),
    asyncHandler(controller.create)
);

router.put(
    "/:id",
    requirePermission("USERS", "UPDATE"),
    asyncHandler(controller.update)
);

router.patch(
    "/:id/status",
    requireRole("ADMIN"),
    requirePermission("USERS", "UPDATE"),
    asyncHandler(controller.status)
);

router.delete(
    "/:id",
    requireRole("ADMIN"),
    requirePermission("USERS", "DELETE"),
    asyncHandler(controller.remove)
);

export default router;