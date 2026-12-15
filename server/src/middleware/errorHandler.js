import { AppError } from "../utils/AppError.js";

export function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    const isApplicationError = err instanceof AppError;

    const isInvalidJson =
        err.type === "entity.parse.failed";

    const statusCode = isApplicationError
        ? err.statusCode
        : isInvalidJson
            ? 400
            : 500;

    const message = isApplicationError
        ? err.message
        : isInvalidJson
            ? "Invalid JSON request body"
            : "Internal server error";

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