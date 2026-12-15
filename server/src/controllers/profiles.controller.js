import * as s from "../services/profiles.service.js";

import {
    id, code, text, boolean, fields
} from "../utils/validation.js";

import { success } from "../utils/response.js";

export async function categories(req, res) {
    return success(
        res, "Categories retrieved",
        await s.listCategories()
    );
}

export async function createCategory(req, res) {
    const b = fields(req.body, ["code", "name"]);

    return success(
        res, "Category created",
        await s.createCategory({
            code: code(b.code, "category code", 10),
            name: text(b.name, "name")
        }),
        201
    );
}

export async function list(req, res) {
    return success(
        res, "Profiles retrieved",
        await s.listProfiles(req.auth.tenantId)
    );
}

export async function create(req, res) {
    const b = fields(req.body, [
        "code", "name", "categoryCode"
    ]);

    return success(
        res, "Profile created",
        await s.createProfile(req.auth.tenantId, {
            code: code(b.code),
            name: text(b.name, "name"),
            categoryCode: code(
                b.categoryCode, "category code", 10
            )
        }),
        201
    );
}

export async function update(req, res) {
    const b = fields(req.body, ["name"]);

    return success(
        res, "Profile updated",
        await s.updateProfile(
            req.auth.tenantId,
            id(req.params.id),
            text(b.name, "name")
        )
    );
}

export async function status(req, res) {
    const b = fields(req.body, ["isActive"]);

    return success(
        res, "Profile status updated",
        await s.setProfileStatus(
            req.auth.tenantId,
            id(req.params.id),
            boolean(b.isActive, "isActive")
        )
    );
}

export async function assign(req, res) {
    return success(
        res, "Profile assigned",
        await s.assignProfile(
            req.auth.tenantId,
            id(req.params.roleId),
            id(req.params.profileId)
        )
    );
}

export async function remove(req, res) {
    return success(
        res, "Profile removed",
        await s.removeProfile(
            req.auth.tenantId,
            id(req.params.roleId),
            id(req.params.profileId)
        )
    );
}

export async function menus(req, res) {
    return success(
        res,
        "Profile menus retrieved",
        await s.getProfileMenus(
            req.auth.tenantId,
            id(req.params.id)
        )
    );
}