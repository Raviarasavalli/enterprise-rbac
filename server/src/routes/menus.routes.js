import { Router } from "express";
import * as c from "../controllers/menus.controller.js";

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

router.use(authenticate, requireActiveUser);

// All authenticated roles can retrieve their own menus.
router.get("/my-menus", run(c.myMenus));

// Administrative endpoints.
router.use(requireRole("ADMIN"));

const master = action =>
    requirePermission("MASTER_DATA", action);

router.get("/", master("READ"), run(c.list));

router.post(
    "/",
    requireCatalogAdmin,
    master("CREATE"),
    run(c.create)
);

router.put(
    "/:id",
    requireCatalogAdmin,
    master("UPDATE"),
    run(c.update)
);

router.patch(
    "/:id/status",
    requireCatalogAdmin,
    master("UPDATE"),
    run(c.status)
);

router.delete(
    "/:id",
    requireCatalogAdmin,
    master("DELETE"),
    run(c.remove)
);

router.put(
    "/profiles/:profileId/menus/:menuId",
    master("UPDATE"),
    run(c.assign)
);

router.delete(
    "/profiles/:profileId/menus/:menuId",
    master("UPDATE"),
    run(c.removeAssignment)
);

export default router;