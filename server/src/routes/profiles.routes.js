import { Router } from "express";
import * as c from "../controllers/profiles.controller.js";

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

const master = action =>
    requirePermission("MASTER_DATA", action);

const roles = action =>
    requirePermission("ROLES", action);

router.get(
    "/categories",
    master("READ"),
    run(c.categories)
);

router.post(
    "/categories",
    requireCatalogAdmin,
    master("CREATE"),
    run(c.createCategory)
);

router.get("/", master("READ"), run(c.list));

router.post("/", master("CREATE"), run(c.create));

router.put("/:id", master("UPDATE"), run(c.update));

router.patch(
    "/:id/status",
    master("UPDATE"),
    run(c.status)
);

router.put(
    "/roles/:roleId/profiles/:profileId",
    roles("UPDATE"),
    run(c.assign)
);

router.delete(
    "/roles/:roleId/profiles/:profileId",
    roles("UPDATE"),
    run(c.remove)
);

router.get(
    "/:id/menus",
    master("READ"),
    run(c.menus)
);

export default router;