export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export interface CurrentUser {
    id: string;
    fullName: string;
    email: string;
    isActive: boolean;
    tenantId: string;
    tenantCode: string;
    clientCode: string;
    roles: string[];
}

export interface MenuItem {
    id: string;
    code: string;
    label: string;
    route: string | null;
    icon: string | null;
    parentId: string | null;
    displayOrder: number;
    children: MenuItem[];
}

export type Action =
    "create" | "read" | "update" | "delete";

export interface CrudPermission {
    create: boolean;
    read: boolean;
    update: boolean;
    delete: boolean;
}

export type PermissionMap =
    Record<string, CrudPermission>;

export interface Profile {
    id: string;
    code: string;
    name: string;
    category_code: string;
    is_active?: boolean;
    category_name?: string;
}

export interface UserContext {
    user: CurrentUser;
    role: string | null;
    profiles: Profile[];
    menus: MenuItem[];
    permissions: PermissionMap;
}

export interface UserRecord {
    id: string;
    full_name: string;
    email: string;
    account_active: boolean;
    membership_active: boolean;
    role_id: string | null;
    role_code: string | null;
    role_name: string | null;
    created_at: string;
}

export interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface UserList {
    users: UserRecord[];
    pagination: Pagination;
}

export interface Role {
    id: string;
    code: string;
    name: string;
    is_active: boolean;
}

export interface RolePermission {
    object_id: string;
    code: string;
    name: string;
    can_create: boolean;
    can_read: boolean;
    can_update: boolean;
    can_delete: boolean;
}

export interface RoleDetails extends Role {
    profiles: Profile[];
    permissions: RolePermission[];
}

export interface CatalogMenu {
    id: string;
    code: string;
    label: string;
    route: string | null;
    icon: string | null;
    parent_id: string | null;
    display_order: number;
    is_active: boolean;
}

export interface ResourceObject {
    id: string;
    code: string;
    name: string;
    is_active: boolean;
}

export interface Category {
    code: string;
    name: string;
}

export interface DashboardCard {
    code: string;
    label: string;
    value: number | string;
}

export interface DashboardData {
    welcome: string;
    role: string | null;
    cards: DashboardCard[];
}