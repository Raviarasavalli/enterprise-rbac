
import { AppError } from "../utils/AppError.js";

function validateBody(body, allowedFields) {
    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {
        throw new AppError(
            "A valid JSON request body is required",
            400
        );
    }

    const unknownFields = Object.keys(body).filter(
        (key) => !allowedFields.includes(key)
    );

    if (unknownFields.length > 0) {
        throw new AppError(
            "Request contains unsupported fields",
            400
        );
    }
}

function normalizeEmail(value) {
    if (typeof value !== "string") {
        throw new AppError("Email is required", 400);
    }

    const email = value.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
        email.length > 254 ||
        !emailPattern.test(email)
    ) {
        throw new AppError(
            "Enter a valid email address",
            400
        );
    }

    return email;
}

function validatePassword(password, registration = false) {
    if (
        typeof password !== "string" ||
        password.length === 0
    ) {
        throw new AppError("Password is required", 400);
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        throw new AppError(
            "Password must not exceed 72 UTF-8 bytes",
            400
        );
    }

    if (
        registration &&
        (
            password.length < 12 ||
            password.trim().length === 0
        )
    ) {
        throw new AppError(
            "Password must contain at least 12 characters",
            400
        );
    }

    return password;
}

function normalizeCode(value, fieldName) {
    if (typeof value !== "string") {
        throw new AppError(
            `${fieldName} is required`,
            400
        );
    }

    const code = value.trim().toUpperCase();

    if (!/^[A-Z0-9_-]{1,50}$/.test(code)) {
        throw new AppError(
            `${fieldName} is invalid`,
            400
        );
    }

    return code;
}

export function validateRegistration(req, res, next) {
    validateBody(req.body, [
        "fullName",
        "email",
        "password"
    ]);

    const { fullName, email, password } = req.body;

    if (typeof fullName !== "string") {
        throw new AppError(
            "Full name is required",
            400
        );
    }

    const normalizedName = fullName.trim();

    if (
        normalizedName.length < 2 ||
        normalizedName.length > 150
    ) {
        throw new AppError(
            "Full name must contain 2 to 150 characters",
            400
        );
    }

    req.validatedBody = {
        fullName: normalizedName,
        email: normalizeEmail(email),
        password: validatePassword(password, true)
    };

    next();
}

export function validateLogin(req, res, next) {
    validateBody(req.body, [
        "email",
        "password",
        "clientCode",
        "tenantCode"
    ]);

    req.validatedBody = {
        email: normalizeEmail(req.body.email),

        password: validatePassword(
            req.body.password
        ),

        clientCode: normalizeCode(
            req.body.clientCode,
            "Client code"
        ),

        tenantCode: normalizeCode(
            req.body.tenantCode,
            "Tenant code"
        )
    };

    next();
}
