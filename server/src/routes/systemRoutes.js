import { Router } from "express";

import {
    healthCheck,
    databaseTest
} from "../controllers/systemController.js";

import {
    asyncHandler
} from "../utils/asyncHandler.js";

const router = Router();

router.get("/health", healthCheck);

router.get(
    "/db-test",
    asyncHandler(databaseTest)
);

export default router;