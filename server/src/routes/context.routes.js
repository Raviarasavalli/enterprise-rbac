import { Router } from "express";
import * as c from "../controllers/context.controller.js";

import { authenticate }
    from "../middleware/auth.middleware.js";

import {
    requireActiveUser,
    requirePermission
} from "../middleware/authorize.middleware.js";

import { asyncHandler as run }
    from "../utils/asyncHandler.js";

const router = Router();

router.use(authenticate, requireActiveUser);

router.get(
    "/context/me",
    run(c.context)
);

router.get(
    "/dashboard",
    requirePermission("DASHBOARD", "READ"),
    run(c.dashboard)
);

export default router;