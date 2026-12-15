export async function getProfileMenus(tenantId, profileId) {
    found(
        await pool.query(`
            SELECT id
            FROM rbac.profiles
            WHERE tenant_id = $1
              AND id = $2
        `, [tenantId, profileId]),
        "Profile not found"
    );

    const result = await pool.query(`
        SELECT
            m.id,
            m.code,
            m.label,
            m.route,
            m.icon,
            m.parent_id,
            m.display_order,
            m.is_active
        FROM rbac.profile_menus pm
        JOIN rbac.profiles p
            ON p.id = pm.profile_id
        JOIN rbac.menu_items m
            ON m.id = pm.menu_id
        WHERE p.tenant_id = $1
          AND p.id = $2
        ORDER BY m.display_order, m.id
    `, [tenantId, profileId]);

    return result.rows;
}