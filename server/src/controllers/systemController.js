import {
    getHealthStatus,
    getDatabaseStatus
} from "../services/systemService.js";

export function healthCheck(req, res) {
    const data = getHealthStatus();

    return res.status(200).json({
        success: true,
        message: "Enterprise RBAC API is running",
        data
    });
}

export async function databaseTest(req, res) {
    const data = await getDatabaseStatus();

    return res.status(200).json({
        success: true,
        message: "Database connected successfully",
        data
    });
}