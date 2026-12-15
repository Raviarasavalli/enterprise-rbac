
import { Router } from "express";

import {
    register,
    login,
    me,
    logout
} from "../controllers/auth.controller.js";

import {
    validateRegistration,
    validateLogin
} from "../middleware/validation.middleware.js";

import {
    loginLimiter,
    registrationLimiter
} from "../middleware/rateLimit.middleware.js";

import {
    requireJson
} from "../middleware/origin.middleware.js";

import {
    authenticate
} from "../middleware/auth.middleware.js";

import {
    requireActiveUser
} from "../middleware/authorize.middleware.js";

import {
    asyncHandler
} from "../utils/asyncHandler.js";

const router = Router();

// Authentication responses must not be cached.
router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

router.post(
    "/register",
    registrationLimiter,
    requireJson,
    validateRegistration,
    asyncHandler(register)
);

router.post(
    "/login",
    loginLimiter,
    requireJson,
    validateLogin,
    asyncHandler(login)
);

router.get(
    "/me",
    authenticate,
    requireActiveUser,
    me
);

router.post(
    "/logout",
    authenticate,
    requireActiveUser,
    asyncHandler(logout)
);

export default router;
