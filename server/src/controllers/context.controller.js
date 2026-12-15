import * as s from "../services/context.service.js";
import { success } from "../utils/response.js";

export async function context(req, res) {
    return success(
        res,
        "User context retrieved",
        await s.getUserContext(
            req.auth,
            req.user
        )
    );
}

export async function dashboard(req, res) {
    return success(
        res,
        "Dashboard retrieved",
        await s.getDashboard(
            req.auth,
            req.user
        )
    );
}