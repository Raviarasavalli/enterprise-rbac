import * as s from "../services/objects.service.js";

import {
    id, code, text, boolean, fields
} from "../utils/validation.js";

import { success } from "../utils/response.js";

export async function list(req, res) {
    return success(
        res, "Objects retrieved",
        await s.listObjects()
    );
}

export async function create(req, res) {
    const b = fields(req.body, ["code", "name"]);

    return success(
        res, "Object created",
        await s.createObject({
            code: code(b.code),
            name: text(b.name, "name")
        }),
        201
    );
}

export async function rolePermissions(req, res) {
    return success(
        res, "Role permissions retrieved",
        await s.listRolePermissions(
            req.auth.tenantId,
            id(req.params.roleId)
        )
    );
}

export async function save(req, res) {
    const b = fields(req.body, [
        "canCreate",
        "canRead",
        "canUpdate",
        "canDelete"
    ]);

    const data = {
        canCreate: boolean(b.canCreate, "canCreate"),
        canRead: boolean(b.canRead, "canRead"),
        canUpdate: boolean(b.canUpdate, "canUpdate"),
        canDelete: boolean(b.canDelete, "canDelete")
    };

    return success(
        res, "Permissions saved",
        await s.savePermissions(
            req.auth.tenantId,
            id(req.params.roleId),
            id(req.params.objectId),
            data
        )
    );
}

export async function remove(req, res) {
    return success(
        res, "Permissions removed",
        await s.removePermissions(
            req.auth.tenantId,
            id(req.params.roleId),
            id(req.params.objectId)
        )
    );
}