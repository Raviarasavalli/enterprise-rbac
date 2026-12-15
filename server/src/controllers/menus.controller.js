import * as s from "../services/menus.service.js";

import {
    id, code, text, integer, boolean, fields
} from "../utils/validation.js";

import { AppError } from "../utils/AppError.js";
import { success } from "../utils/response.js";

function menuData(body, creating = false) {
    fields(body, [
        ...(creating ? ["code"] : []),
        "label",
        "route",
        "icon",
        "parentId",
        "displayOrder"
    ]);

    const route = body.route == null
        ? null
        : text(body.route, "route", 255);

    if (
        route !== null &&
        !/^\/[A-Za-z0-9/_-]*$/.test(route)
    ) {
        throw new AppError(
            "Only internal application routes are allowed",
            400
        );
    }

    return {
        ...(creating ? {
            code: code(body.code)
        } : {}),

        label: text(body.label, "label"),

        route,

        icon: body.icon == null
            ? null
            : text(body.icon, "icon", 100),

        parentId: body.parentId == null
            ? null
            : id(body.parentId, "parentId"),

        displayOrder: integer(
            body.displayOrder ?? 0,
            "displayOrder",
            0,
            100000
        )
    };
}

export async function list(req, res) {
    return success(
        res, "Menus retrieved",
        await s.listMenus()
    );
}

export async function create(req, res) {
    return success(
        res, "Menu created",
        await s.createMenu(menuData(req.body, true)),
        201
    );
}

export async function update(req, res) {
    return success(
        res, "Menu updated",
        await s.updateMenu(
            id(req.params.id),
            menuData(req.body)
        )
    );
}

export async function status(req, res) {
    const b = fields(req.body, ["isActive"]);

    return success(
        res, "Menu status updated",
        await s.setMenuStatus(
            id(req.params.id),
            boolean(b.isActive, "isActive")
        )
    );
}

export async function remove(req, res) {
    return success(
        res, "Menu disabled",
        await s.setMenuStatus(
            id(req.params.id), false
        )
    );
}

export async function assign(req, res) {
    return success(
        res, "Menu assigned",
        await s.assignMenu(
            req.auth.tenantId,
            id(req.params.profileId),
            id(req.params.menuId)
        )
    );
}

export async function removeAssignment(req, res) {
    return success(
        res, "Menu assignment removed",
        await s.removeMenu(
            req.auth.tenantId,
            id(req.params.profileId),
            id(req.params.menuId)
        )
    );
}

export async function myMenus(req, res) {
    return success(
        res,
        "Menus retrieved",
        await s.getMyMenus(
            req.auth.userId,
            req.auth.tenantId
        )
    );
}