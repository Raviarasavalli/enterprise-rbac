import { Router } from "express";
import * as c from "../controllers/objects.controller.js";

import { authenticate }
    from "../middleware/auth.middleware.js";

import {
    requireActiveUser,
    requireRole,
    requirePermission,
    requireCatalogAdmin
} from "../middleware/authorize.middleware.js";

import { asyncHandler as run }
    from "../utils/asyncHandler.js";

const router = Router();

router.use(
    authenticate,
    requireActiveUser,
    requireRole("ADMIN")
);

router.get(
    "/",
    requirePermission("MASTER_DATA", "READ"),
    run(c.list)
);

router.post(
    "/",
    requireCatalogAdmin,
    requirePermission("MASTER_DATA", "CREATE"),
    run(c.create)
);

router.get(
    "/roles/:roleId/permissions",
    requirePermission("ROLES", "READ"),
    run(c.rolePermissions)
);

router.put(
    "/roles/:roleId/permissions/:objectId",
    requirePermission("ROLES", "UPDATE"),
    run(c.save)
);

router.delete(
    "/roles/:roleId/permissions/:objectId",
    requirePermission("ROLES", "DELETE"),
    run(c.remove)
);

export default router;