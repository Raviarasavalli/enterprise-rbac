-- 1. Verify initial roles.
SELECT
    t.code AS tenant,
    r.id,
    r.code,
    r.name,
    r.is_active
FROM rbac.roles r
JOIN rbac.tenants t
    ON t.id = r.tenant_id
ORDER BY t.code, r.code;


-- 2. Verify profile categories.
SELECT code, name
FROM rbac.profile_categories
ORDER BY code;


-- 3. Verify role-profile relationships.
SELECT
    r.code AS role,
    p.code AS profile,
    p.category_code
FROM rbac.role_profiles rp
JOIN rbac.roles r
    ON r.id = rp.role_id
   AND r.tenant_id = rp.tenant_id
JOIN rbac.profiles p
    ON p.id = rp.profile_id
   AND p.tenant_id = rp.tenant_id
JOIN rbac.tenants t
    ON t.id = rp.tenant_id
JOIN rbac.clients c
    ON c.id = t.client_id
WHERE c.code = 'DEMO'
  AND t.code = 'HQ'
ORDER BY r.code, p.code;


-- 4. Verify menu relationships.
SELECT
    p.code AS profile,
    m.code AS menu,
    m.label,
    m.parent_id,
    m.display_order
FROM rbac.profile_menus pm
JOIN rbac.profiles p
    ON p.id = pm.profile_id
JOIN rbac.menu_items m
    ON m.id = pm.menu_id
ORDER BY p.code, m.display_order;


-- 5. Verify initial top-level menu counts.
SELECT
    r.code AS role,
    COUNT(DISTINCT m.id) AS menu_count
FROM rbac.roles r
JOIN rbac.tenants t
    ON t.id = r.tenant_id
JOIN rbac.clients c
    ON c.id = t.client_id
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
WHERE c.code = 'DEMO'
  AND t.code = 'HQ'
  AND r.is_active = TRUE
  AND p.is_active = TRUE
  AND m.is_active = TRUE
  AND m.parent_id IS NULL
  AND p.category_code = 'MNP'
GROUP BY r.code
ORDER BY r.code;


-- 6. Verify CRUD permissions.
SELECT
    r.code AS role,
    o.code AS object,
    rop.can_create,
    rop.can_read,
    rop.can_update,
    rop.can_delete
FROM rbac.role_object_permissions rop
JOIN rbac.roles r
    ON r.id = rop.role_id
   AND r.tenant_id = rop.tenant_id
JOIN rbac.objects o
    ON o.id = rop.object_id
JOIN rbac.tenants t
    ON t.id = rop.tenant_id
JOIN rbac.clients c
    ON c.id = t.client_id
WHERE c.code = 'DEMO'
  AND t.code = 'HQ'
ORDER BY r.code, o.code;


-- 7. Verify single-role rule.
-- Expected: zero rows.
SELECT
    user_id,
    tenant_id,
    COUNT(*) AS role_count
FROM rbac.user_roles
GROUP BY user_id, tenant_id
HAVING COUNT(*) > 1;


-- 8. Verify sample account configuration.
SELECT
    email,
    is_active,
    LENGTH(password_hash) = 60 AS hash_configured
FROM rbac.users
WHERE email IN (
    'admin@example.com',
    'staff@example.com',
    'public@example.com'
);