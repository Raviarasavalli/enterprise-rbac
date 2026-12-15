
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";

import { notFound } from "./middleware/notFound.js";
import {
    errorHandler
} from "./middleware/errorHandler.js";

const app = express();

// Disable framework identification header
app.disable("x-powered-by");

// Add security-related HTTP headers
app.use(helmet());

// Allow the configured frontend origin
app.use(cors({
    origin: env.clientOrigin
}));

// Parse JSON request bodies
app.use(express.json({
    limit: "100kb"
}));

// Register application API routes
app.use("/api", apiRoutes);

// Handle unknown routes
app.use(notFound);

// Centralized error handling
app.use(errorHandler);

export default app;
