import { Router } from "express";

import systemRoutes from "./systemRoutes.js";
import authRoutes from "./auth.routes.js";
import accessRoutes from "./access.routes.js";

import usersRoutes from "./users.routes.js";
import rolesRoutes from "./roles.routes.js";
import profilesRoutes from "./profiles.routes.js";
import menusRoutes from "./menus.routes.js";
import objectsRoutes from "./objects.routes.js";
import contextRoutes from "./context.routes.js";

const router = Router();

// Prevent caching of authenticated API responses.
router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// Existing APIs.
router.use("/", systemRoutes);
router.use("/auth", authRoutes);

// Authorization test endpoints for development.
if (process.env.NODE_ENV === "development") {
    router.use("/access", accessRoutes);
}

// Business modules.
router.use("/users", usersRoutes);
router.use("/roles", rolesRoutes);
router.use("/profiles", profilesRoutes);
router.use("/menus", menusRoutes);
router.use("/objects", objectsRoutes);

// Context and dashboard.
router.use("/", contextRoutes);

export default router;