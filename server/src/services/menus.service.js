import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { withTransaction } from "../utils/transaction.js";
import { found } from "../utils/validation.js";

export async function listMenus() {
    const result = await pool.query(`
        SELECT
            id, code, label, route, icon,
            parent_id, display_order, is_active
        FROM rbac.menu_items
        ORDER BY display_order, id
    `);

    return result.rows;
}

async function validateParent(
    client,
    menuId,
    parentId
) {
    if (parentId === null) {
        return;
    }

    found(
        await client.query(`
            SELECT id
            FROM rbac.menu_items
            WHERE id = $1
              AND is_active = TRUE
        `, [parentId]),
        "Active parent menu not found"
    );

    if (menuId === null) {
        return;
    }

    const result = await client.query(`
        WITH RECURSIVE ancestors AS (
            SELECT id, parent_id
            FROM rbac.menu_items
            WHERE id = $1

            UNION

            SELECT m.id, m.parent_id
            FROM rbac.menu_items m
            JOIN ancestors a
                ON m.id = a.parent_id
        )
        SELECT id
        FROM ancestors
        WHERE id = $2
    `, [parentId, menuId]);

    if (result.rowCount > 0) {
        throw new AppError(
            "Circular menu hierarchy is not allowed",
            409
        );
    }
}

export async function createMenu(data) {
    return withTransaction(async client => {
        await client.query(
            "LOCK TABLE rbac.menu_items IN SHARE ROW EXCLUSIVE MODE"
        );

        await validateParent(
            client,
            null,
            data.parentId
        );

        return found(
            await client.query(`
                INSERT INTO rbac.menu_items (
                    code,
                    label,
                    route,
                    icon,
                    parent_id,
                    display_order
                )
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING
                    id, code, label, route, icon,
                    parent_id, display_order, is_active
            `, [
                data.code,
                data.label,
                data.route,
                data.icon,
                data.parentId,
                data.displayOrder
            ])
        );
    });
}

export async function updateMenu(menuId, data) {
    return withTransaction(async client => {
        await client.query(
            "LOCK TABLE rbac.menu_items IN SHARE ROW EXCLUSIVE MODE"
        );

        found(
            await client.query(`
                SELECT id
                FROM rbac.menu_items
                WHERE id = $1
            `, [menuId]),
            "Menu not found"
        );

        await validateParent(
            client,
            menuId,
            data.parentId
        );

        return found(
            await client.query(`
                UPDATE rbac.menu_items
                SET label = $1,
                    route = $2,
                    icon = $3,
                    parent_id = $4,
                    display_order = $5
                WHERE id = $6
                RETURNING
                    id, code, label, route, icon,
                    parent_id, display_order, is_active
            `, [
                data.label,
                data.route,
                data.icon,
                data.parentId,
                data.displayOrder,
                menuId
            ])
        );
    });
}

export async function setMenuStatus(menuId, isActive) {
    return found(
        await pool.query(`
            UPDATE rbac.menu_items
            SET is_active = $1
            WHERE id = $2
            RETURNING id, code, label, is_active
        `, [isActive, menuId]),
        "Menu not found"
    );
}

export async function assignMenu(
    tenantId,
    profileId,
    menuId
) {
    return withTransaction(async client => {
        found(
            await client.query(`
                SELECT id
                FROM rbac.profiles
                WHERE id = $1
                  AND tenant_id = $2
                  AND category_code = 'MNP'
                  AND is_active = TRUE
                FOR SHARE
            `, [profileId, tenantId]),
            "Active menu profile not found"
        );

        found(
            await client.query(`
                SELECT id
                FROM rbac.menu_items
                WHERE id = $1
                  AND is_active = TRUE
                FOR SHARE
            `, [menuId]),
            "Active menu not found"
        );

        await client.query(`
            INSERT INTO rbac.profile_menus (
                profile_id,
                menu_id,
                category_code
            )
            VALUES ($1, $2, 'MNP')
            ON CONFLICT DO NOTHING
        `, [profileId, menuId]);

        return { profileId, menuId };
    });
}

export async function removeMenu(
    tenantId,
    profileId,
    menuId
) {
    found(
        await pool.query(`
            DELETE FROM rbac.profile_menus pm
            USING rbac.profiles p
            WHERE pm.profile_id = p.id
              AND p.tenant_id = $1
              AND pm.profile_id = $2
              AND pm.menu_id = $3
            RETURNING pm.menu_id
        `, [tenantId, profileId, menuId]),
        "Menu assignment not found"
    );

    return { profileId, menuId, removed: true };
}

export function buildMenuTree(rows) {
    const map = new Map();

    for (const row of rows) {
        map.set(String(row.id), {
            id: row.id,
            code: row.code,
            label: row.label,
            route: row.route,
            icon: row.icon,
            parentId: row.parent_id,
            displayOrder: row.display_order,
            children: []
        });
    }

    const roots = [];

    for (const menu of map.values()) {
        if (menu.parentId === null) {
            roots.push(menu);

        } else {
            const parent = map.get(
                String(menu.parentId)
            );

            if (parent) {
                parent.children.push(menu);
            }
        }
    }

    function sortTree(items) {
        items.sort(
            (a, b) =>
                a.displayOrder - b.displayOrder ||
                String(a.id).localeCompare(
                    String(b.id)
                )
        );

        for (const item of items) {
            sortTree(item.children);
        }

        return items;
    }

    return sortTree(roots);
}

export async function getMyMenus(
    userId,
    tenantId
) {
    const result = await pool.query(`
        WITH RECURSIVE permitted AS (
            SELECT DISTINCT
                m.id,
                m.code,
                m.label,
                m.route,
                m.icon,
                m.parent_id,
                m.display_order

            FROM rbac.user_roles ur

            JOIN rbac.users u
                ON u.id = ur.user_id

            JOIN rbac.user_tenants ut
                ON ut.user_id = ur.user_id
               AND ut.tenant_id = ur.tenant_id

            JOIN rbac.roles r
                ON r.id = ur.role_id
               AND r.tenant_id = ur.tenant_id

            JOIN rbac.role_profiles rp
                ON rp.role_id = r.id
               AND rp.tenant_id = r.tenant_id

            JOIN rbac.profiles p
                ON p.id = rp.profile_id
               AND p.tenant_id = rp.tenant_id

            JOIN rbac.profile_menus pm
                ON pm.profile_id = p.id

            JOIN rbac.menu_items m
                ON m.id = pm.menu_id

            WHERE ur.user_id = $1
              AND ur.tenant_id = $2
              AND u.is_active = TRUE
              AND ut.is_active = TRUE
              AND r.is_active = TRUE
              AND p.is_active = TRUE
              AND p.category_code = 'MNP'
              AND m.is_active = TRUE
        ),

        visible_tree AS (
            SELECT *
            FROM permitted
            WHERE parent_id IS NULL

            UNION ALL

            SELECT child.*
            FROM permitted child
            JOIN visible_tree parent
                ON child.parent_id = parent.id
        )

        SELECT *
        FROM visible_tree
        ORDER BY display_order, id
    `, [userId, tenantId]);

    return buildMenuTree(result.rows);
}