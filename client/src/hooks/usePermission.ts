import { useAuth } from "./useAuth";
import type { Action } from "../types";

export function usePermission() {
    const { context } = useAuth();

    function can(resource: string, action: Action): boolean {
        return context?.permissions[resource]?.[action] === true;
    }

    const isAdmin = context?.role === "ADMIN";

    const isCatalogAdmin =
        isAdmin &&
        context?.user.clientCode === "DEMO" &&
        context?.user.tenantCode === "HQ";

    return {
        can,
        isAdmin,
        isCatalogAdmin
    };
}