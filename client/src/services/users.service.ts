import { api, getData } from "./api";
import type { UserList, UserRecord } from "../types";

export interface CreateUserInput {
    fullName: string;
    email: string;
    password: string;
    roleId: string;
}

export const usersService = {
    list(page: number, limit: number, search: string) {
        return getData<UserList>("/users", {
            page,
            limit,
            ...(search ? { search } : {})
        });
    },

    get(id: string) {
        return getData<UserRecord>(`/users/${id}`);
    },

    async create(data: CreateUserInput) {
        await api.post("/users", data);
    },

    async update(id: string, fullName: string) {
        await api.put(`/users/${id}`, { fullName });
    },

    async status(id: string, isActive: boolean) {
        await api.patch(`/users/${id}/status`, {
            isActive
        });
    },

    async remove(id: string) {
        await api.delete(`/users/${id}`);
    }
};