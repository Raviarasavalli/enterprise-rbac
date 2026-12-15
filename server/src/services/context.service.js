import { pool } from "../config/db.js";

import {
    getMyMenus
} from "./menus.service.js";

import {
    getPermissionSummary
} from "./permission.service.js";

export async function getUserContext(auth, user) {
    const profilesQuery = pool.query(`
        SELECT DISTINCT
            p.id,
            p.code,
            p.name,
            p.category_code
        FROM rbac.user_roles ur
        JOIN rbac.roles r
            ON r.id = ur.role_id
           AND r.tenant_id = ur.tenant_id
        JOIN rbac.role_profiles rp
            ON rp.role_id = r.id
           AND rp.tenant_id = r.tenant_id
        JOIN rbac.profiles p
            ON p.id = rp.profile_id
           AND p.tenant_id = rp.tenant_id
        WHERE ur.user_id = $1
          AND ur.tenant_id = $2
          AND r.is_active = TRUE
          AND p.is_active = TRUE
        ORDER BY p.category_code, p.name
    `, [auth.userId, auth.tenantId]);

    const [
        profiles,
        menus,
        permissions
    ] = await Promise.all([
        profilesQuery,

        getMyMenus(
            auth.userId,
            auth.tenantId
        ),

        getPermissionSummary(
            auth.userId,
            auth.tenantId
        )
    ]);

    return {
        user,
        role: user.roles[0] ?? null,
        profiles: profiles.rows,
        menus,
        permissions
    };
}

export async function getDashboard(auth, user) {
    const permissions = await getPermissionSummary(
        auth.userId,
        auth.tenantId
    );

    const cards = [];

    if (permissions.USERS?.read) {
        const result = await pool.query(`
            SELECT
                COUNT(*) AS total_users,

                COUNT(*) FILTER (
                    WHERE ut.is_active = TRUE
                      AND u.is_active = TRUE
                ) AS active_users

            FROM rbac.user_tenants ut

            JOIN rbac.users u
                ON u.id = ut.user_id

            WHERE ut.tenant_id = $1
        `, [auth.tenantId]);

        const row = result.rows[0];

        cards.push({
            code: "TOTAL_USERS",
            label: "Total Users",
            value: Number(row.total_users)
        });

        cards.push({
            code: "ACTIVE_USERS",
            label: "Active Users",
            value: Number(row.active_users)
        });
    }

    if (permissions.ROLES?.read) {
        const result = await pool.query(`
            SELECT COUNT(*) AS total
            FROM rbac.roles
            WHERE tenant_id = $1
              AND is_active = TRUE
        `, [auth.tenantId]);

        cards.push({
            code: "ACTIVE_ROLES",
            label: "Active Roles",
            value: Number(result.rows[0].total)
        });
    }

    if (permissions.MASTER_DATA?.read) {
        const result = await pool.query(`
            SELECT COUNT(*) AS total
            FROM rbac.profiles
            WHERE tenant_id = $1
              AND is_active = TRUE
        `, [auth.tenantId]);

        cards.push({
            code: "ACTIVE_PROFILES",
            label: "Active Profiles",
            value: Number(result.rows[0].total)
        });
    }

    if (permissions.PUBLIC_REPORTS?.read) {
        cards.push({
            code: "PUBLIC_REPORTS_ACCESS",
            label: "Public Reports Access",
            value: "Available"
        });
    }

    return {
        welcome: `Welcome, ${user.fullName}`,
        role: user.roles[0] ?? null,
        cards
    };
}