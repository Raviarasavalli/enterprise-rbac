import { api, getData } from "./api";

import type {
    CurrentUser,
    UserContext,
    MenuItem
} from "../types";

export interface LoginInput {
    email: string;
    password: string;
    clientCode: string;
    tenantCode: string;
}

export interface RegistrationInput {
    fullName: string;
    email: string;
    password: string;
}

export const authService = {
    async login(data: LoginInput) {
        await api.post("/auth/login", data);
    },

    async register(data: RegistrationInput) {
        await api.post("/auth/register", data);
    },

    me() {
        return getData<CurrentUser>("/auth/me");
    },

    context() {
        return getData<UserContext>("/context/me");
    },

    menus() {
        return getData<MenuItem[]>("/menus/my-menus");
    },

    async logout() {
        await api.post("/auth/logout");
    }
};