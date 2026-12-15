import { AppError } from "./AppError.js";

export function id(value, field = "ID") {
    const text = String(value ?? "");

    if (
        !/^[1-9]\d{0,18}$/.test(text) ||
        BigInt(text) > 9223372036854775807n
    ) {
        throw new AppError(`Invalid ${field}`, 400);
    }

    return text;
}

export function text(value, field, max = 150) {
    if (
        typeof value !== "string" ||
        !value.trim() ||
        value.trim().length > max
    ) {
        throw new AppError(`Invalid ${field}`, 400);
    }

    return value.trim();
}

export function code(value, field = "code", max = 50) {
    const result = text(value, field, max)
        .toUpperCase();

    if (!/^[A-Z0-9_-]+$/.test(result)) {
        throw new AppError(`Invalid ${field}`, 400);
    }

    return result;
}

export function boolean(value, field) {
    if (typeof value !== "boolean") {
        throw new AppError(
            `${field} must be a boolean`,
            400
        );
    }

    return value;
}

export function email(value) {
    const result = text(value, "email", 254)
        .toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) {
        throw new AppError("Invalid email", 400);
    }

    return result;
}

export function password(value) {
    if (
        typeof value !== "string" ||
        value.length < 12 ||
        !value.trim() ||
        Buffer.byteLength(value, "utf8") > 72
    ) {
        throw new AppError("Invalid password", 400);
    }

    return value;
}

export function integer(value, field, min, max) {
    if (
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        throw new AppError(`Invalid ${field}`, 400);
    }

    if (!/^\d+$/.test(String(value))) {
        throw new AppError(`Invalid ${field}`, 400);
    }

    const number = Number(value);

    if (
        !Number.isSafeInteger(number) ||
        number < min ||
        number > max
    ) {
        throw new AppError(`Invalid ${field}`, 400);
    }

    return number;
}

export function pagination(query) {
    const page = integer(
        query.page ?? 1, "page", 1, 1000000
    );

    const limit = integer(
        query.limit ?? 10, "limit", 1, 100
    );

    const search = query.search === undefined
        ? ""
        : text(query.search, "search", 150);

    return {
        page,
        limit,
        search,
        offset: (page - 1) * limit
    };
}

export function fields(body, allowed) {
    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {
        throw new AppError("Invalid request body", 400);
    }

    if (
        Object.keys(body).some(
            key => !allowed.includes(key)
        )
    ) {
        throw new AppError(
            "Unsupported request fields",
            400
        );
    }

    return body;
}

export function found(result, message = "Record not found") {
    if (result.rowCount === 0) {
        throw new AppError(message, 404);
    }

    return result.rows[0];
}