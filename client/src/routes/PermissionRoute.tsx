import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { usePermission } from "../hooks/usePermission";

export default function PermissionRoute({
    resource,
    additionalResources = [],
    adminOnly = false,
    children
}: {
    resource: string;
    additionalResources?: string[];
    adminOnly?: boolean;
    children: ReactNode;
}) {
    const { can, isAdmin } = usePermission();

    const allowed =
        can(resource, "read") &&
        additionalResources.every(
            item => can(item, "read")
        ) &&
        (!adminOnly || isAdmin);

    if (!allowed) {
        return <Navigate to="/forbidden" replace />;
    }

    return <>{children}</>;
}