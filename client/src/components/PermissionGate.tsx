import type { ReactNode } from "react";
import type { Action } from "../types";
import { usePermission } from "../hooks/usePermission";

export default function PermissionGate({
    resource,
    action,
    adminOnly = false,
    children
}: {
    resource: string;
    action: Action;
    adminOnly?: boolean;
    children: ReactNode;
}) {
    const { can, isAdmin } = usePermission();

    if (adminOnly && !isAdmin) {
        return null;
    }

    return can(resource, action)
        ? <>{children}</>
        : null;
}