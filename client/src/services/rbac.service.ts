import { api, getData } from "./api";

import type {
    Role,
    RoleDetails,
    Profile,
    Category,
    CatalogMenu,
    ResourceObject,
    RolePermission
} from "../types";

export interface MenuInput {
    label: string;
    route: string | null;
    icon: string | null;
    parentId: string | null;
    displayOrder: number;
}

export interface PermissionInput {
    canCreate: boolean;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
}

export const rbacService = {
    roles: () => getData<Role[]>("/roles"),

    role: (id: string) =>
        getData<RoleDetails>(`/roles/${id}`),

    createRole: (code: string, name: string) =>
        api.post("/roles", { code, name }),

    updateRole: (id: string, name: string) =>
        api.put(`/roles/${id}`, { name }),

    roleStatus: (id: string, isActive: boolean) =>
        api.patch(`/roles/${id}/status`, { isActive }),

    assignRole: (userId: string, roleId: string) =>
        api.put(`/roles/users/${userId}/assignment`, { roleId }),

    removeRole: (userId: string) =>
        api.delete(`/roles/users/${userId}/assignment`),

    profiles: () => getData<Profile[]>("/profiles"),

    categories: () =>
        getData<Category[]>("/profiles/categories"),

    createCategory: (code: string, name: string) =>
        api.post("/profiles/categories", { code, name }),

    createProfile: (
        code: string,
        name: string,
        categoryCode: string
    ) => api.post("/profiles", {
        code,
        name,
        categoryCode
    }),

    updateProfile: (id: string, name: string) =>
        api.put(`/profiles/${id}`, { name }),

    profileStatus: (id: string, isActive: boolean) =>
        api.patch(`/profiles/${id}/status`, { isActive }),

    assignProfile: (roleId: string, profileId: string) =>
        api.put(`/profiles/roles/${roleId}/profiles/${profileId}`),

    removeProfile: (roleId: string, profileId: string) =>
        api.delete(`/profiles/roles/${roleId}/profiles/${profileId}`),

    menus: () => getData<CatalogMenu[]>("/menus"),

    createMenu: (data: MenuInput & { code: string }) =>
        api.post("/menus", data),

    updateMenu: (id: string, data: MenuInput) =>
        api.put(`/menus/${id}`, data),

    menuStatus: (id: string, isActive: boolean) =>
        api.patch(`/menus/${id}/status`, { isActive }),

    removeMenu: (id: string) =>
        api.delete(`/menus/${id}`),

    assignMenu: (profileId: string, menuId: string) =>
        api.put(`/menus/profiles/${profileId}/menus/${menuId}`),

    removeMenuAssignment: (profileId: string, menuId: string) =>
        api.delete(`/menus/profiles/${profileId}/menus/${menuId}`),

    objects: () => getData<ResourceObject[]>("/objects"),

    createObject: (code: string, name: string) =>
        api.post("/objects", { code, name }),

    permissions: (roleId: string) =>
        getData<RolePermission[]>(
            `/objects/roles/${roleId}/permissions`
        ),

    savePermissions: (
        roleId: string,
        objectId: string,
        data: PermissionInput
    ) => api.put(
        `/objects/roles/${roleId}/permissions/${objectId}`,
        data
    ),

    removePermissions: (roleId: string, objectId: string) =>
        api.delete(
            `/objects/roles/${roleId}/permissions/${objectId}`
        )
};