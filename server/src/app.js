
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";

import { notFound } from "./middleware/notFound.js";

import {
    errorHandler
} from "./middleware/errorHandler.js";

import {
    protectRequestOrigin
} from "./middleware/origin.middleware.js";

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(cors({
    origin: env.clientOrigin,

    credentials:
        env.auth.transport === "cookie",

    methods: [
        "GET",
        "POST",
        "PATCH",
        "PUT",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-RBAC-Request"
    ]
}));

app.use(express.json({
    limit: "16kb"
}));

app.use(cookieParser());

app.use("/api", protectRequestOrigin);

app.use("/api", apiRoutes);

app.use(notFound);

app.use(errorHandler);

export default app;
