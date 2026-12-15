
import { rateLimit } from "express-rate-limit";

function createLimiter(windowMs, limit, message) {
    return rateLimit({
        windowMs,
        limit,

        standardHeaders: "draft-7",
        legacyHeaders: false,

        handler: (req, res) => {
            res.status(429).json({
                success: false,
                message
            });
        }
    });
}

export const loginLimiter = createLimiter(
    15 * 60 * 1000,
    20,
    "Too many login attempts. Try again later."
);

export const registrationLimiter = createLimiter(
    60 * 60 * 1000,
    10,
    "Too many registration requests. Try again later."
);
