import axios from "axios";
import type { ApiResponse } from "../types";

const baseURL =
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api";

export const api = axios.create({
    baseURL,
    withCredentials: true,
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
        "X-RBAC-Request": "1"
    }
});

api.interceptors.response.use(
    response => response,

    error => {
        if (
            error.response?.status === 401 &&
            !error.config?.url?.includes("/auth/login") &&
            !error.config?.url?.includes("/auth/register")
        ) {
            window.dispatchEvent(
                new Event("rbac:session-expired")
            );
        }

        return Promise.reject(error);
    }
);

export async function getData<T>(
    url: string,
    params?: object
): Promise<T> {
    const response = await api.get<ApiResponse<T>>(
        url,
        { params }
    );

    return response.data.data;
}