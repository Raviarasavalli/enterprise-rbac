import { Router } from "express";
import * as c from "../controllers/roles.controller.js";

import {
    authenticate
} from "../middleware/auth.middleware.js";

import {
    requireActiveUser,
    requireRole,
    requirePermission
} from "../middleware/authorize.middleware.js";

import { asyncHandler as run }
    from "../utils/asyncHandler.js";

const router = Router();

router.use(
    authenticate,
    requireActiveUser,
    requireRole("ADMIN")
);

const permission = action =>
    requirePermission("ROLES", action);

router.get("/", permission("READ"), run(c.list));

router.get("/:id", permission("READ"), run(c.get));

router.post("/", permission("CREATE"), run(c.create));

router.put("/:id", permission("UPDATE"), run(c.update));

router.patch(
    "/:id/status",
    permission("UPDATE"),
    run(c.status)
);

router.put(
    "/users/:userId/assignment",
    permission("UPDATE"),
    run(c.assign)
);

router.delete(
    "/users/:userId/assignment",
    permission("DELETE"),
    run(c.removeAssignment)
);

export default router;