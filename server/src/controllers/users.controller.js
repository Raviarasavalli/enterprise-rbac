import * as service from "../services/users.service.js";

import {
    id,
    text,
    email,
    password,
    boolean,
    pagination,
    fields
} from "../utils/validation.js";

import { success } from "../utils/response.js";

export async function list(req, res) {
    const data = await service.listUsers(
        req.auth.tenantId,
        pagination(req.query)
    );

    return success(res, "Users retrieved", data);
}

export async function get(req, res) {
    const data = await service.getUser(
        req.auth.tenantId,
        id(req.params.id)
    );

    return success(res, "User retrieved", data);
}

export async function create(req, res) {
    const body = fields(req.body, [
        "fullName",
        "email",
        "password",
        "roleId"
    ]);

    const data = await service.createUser(
        req.auth.tenantId,
        {
            fullName: text(body.fullName, "fullName"),
            email: email(body.email),
            password: password(body.password),
            roleId: id(body.roleId, "roleId")
        }
    );

    return success(res, "User created", data, 201);
}

export async function update(req, res) {
    const body = fields(req.body, ["fullName"]);

    const data = await service.updateUser(
        {
            ...req.auth,
            roles: req.user.roles
        },
        id(req.params.id),
        text(body.fullName, "fullName")
    );

    return success(res, "User updated", data);
}

export async function status(req, res) {
    const body = fields(req.body, ["isActive"]);

    const data = await service.setUserStatus(
        req.auth,
        id(req.params.id),
        boolean(body.isActive, "isActive")
    );

    return success(res, "User status updated", data);
}

export async function remove(req, res) {
    const data = await service.setUserStatus(
        req.auth,
        id(req.params.id),
        false
    );

    return success(res, "User access disabled", data);
}