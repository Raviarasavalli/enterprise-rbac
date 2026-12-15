import { AppError } from "../utils/AppError.js";

export function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = 500;
    let message = "Internal server error";

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;

    } else if (err.code === "23505") {
        statusCode = 409;
        message = "Record already exists";

    } else if (err.code === "23503") {
        statusCode = 409;
        message = "Invalid or conflicting relationship";

    } else if (
        ["23502", "23514", "22P02", "22001"]
            .includes(err.code)
    ) {
        statusCode = 400;
        message = "Invalid record data";

    } else if (
        ["40001", "40P01"].includes(err.code)
    ) {
        statusCode = 409;
        message = "Concurrent modification. Retry request.";

    } else if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON request body";

    } else if (err.type === "entity.too.large") {
        statusCode = 413;
        message = "Request body is too large";

    } else if (
        [
            "ECONNREFUSED",
            "ETIMEDOUT",
            "57P01",
            "57P02",
            "57P03",
            "53300",
            "08006"
        ].includes(err.code)
    ) {
        statusCode = 503;
        message = "Service temporarily unavailable";
    }

    if (statusCode >= 500) {
        console.error("Request failed", {
            statusCode,
            code: err.code || "UNKNOWN"
        });
    }

    return res.status(statusCode).json({
        success: false,
        message
    });
}