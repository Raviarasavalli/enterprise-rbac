import * as service from "../services/roles.service.js";

import {
    id, code, text, boolean, fields
} from "../utils/validation.js";

import { success } from "../utils/response.js";

export async function list(req, res) {
    return success(
        res,
        "Roles retrieved",
        await service.listRoles(req.auth.tenantId)
    );
}

export async function get(req, res) {
    return success(
        res,
        "Role retrieved",
        await service.getRole(
            req.auth.tenantId,
            id(req.params.id)
        )
    );
}

export async function create(req, res) {
    const body = fields(req.body, ["code", "name"]);

    return success(
        res,
        "Role created",
        await service.createRole(req.auth.tenantId, {
            code: code(body.code),
            name: text(body.name, "name")
        }),
        201
    );
}

export async function update(req, res) {
    const body = fields(req.body, ["name"]);

    return success(
        res,
        "Role updated",
        await service.updateRole(
            req.auth.tenantId,
            id(req.params.id),
            text(body.name, "name")
        )
    );
}

export async function status(req, res) {
    const body = fields(req.body, ["isActive"]);

    return success(
        res,
        "Role status updated",
        await service.setRoleStatus(
            req.auth.tenantId,
            id(req.params.id),
            boolean(body.isActive, "isActive")
        )
    );
}

export async function assign(req, res) {
    const body = fields(req.body, ["roleId"]);

    return success(
        res,
        "Role assigned",
        await service.assignRole(
            req.auth,
            id(req.params.userId),
            id(body.roleId, "roleId")
        )
    );
}

export async function removeAssignment(req, res) {
    return success(
        res,
        "Role removed",
        await service.removeRole(
            req.auth,
            id(req.params.userId)
        )
    );
}