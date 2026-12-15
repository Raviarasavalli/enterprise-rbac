
BEGIN;

SET LOCAL search_path TO rbac, public;

-- =========================================
-- 1. CLIENT
-- =========================================

INSERT INTO clients (code, name)
VALUES ('DEMO', 'Demo Technologies');

-- =========================================
-- 2. TENANT
-- =========================================

INSERT INTO tenants (client_id, code, name)
SELECT id, 'HQ', 'Head Office'
FROM clients
WHERE code = 'DEMO';

-- =========================================
-- 3. USERS
-- =========================================

INSERT INTO users
    (full_name, email, password_hash, is_active)
VALUES
    (
        'Demo Admin',
        'admin@example.com',
        'NOT_CONFIGURED',
        FALSE
    ),
    (
        'Demo Staff',
        'staff@example.com',
        'NOT_CONFIGURED',
        FALSE
    ),
    (
        'Demo Public',
        'public@example.com',
        'NOT_CONFIGURED',
        FALSE
    );

-- =========================================
-- 4. USER TENANT MEMBERSHIP
-- =========================================

INSERT INTO user_tenants (user_id, tenant_id)
SELECT u.id, t.id
FROM users u
CROSS JOIN tenants t
JOIN clients c ON c.id = t.client_id
WHERE c.code = 'DEMO'
  AND t.code = 'HQ'
  AND u.email IN (
      'admin@example.com',
      'staff@example.com',
      'public@example.com'
  );

-- =========================================
-- 5. ROLES
-- =========================================

INSERT INTO roles
    (tenant_id, code, name, description)
SELECT t.id, v.code, v.name, v.description
FROM tenants t
JOIN clients c ON c.id = t.client_id
CROSS JOIN (
    VALUES
        ('ADMIN', 'Admin', 'Administrative access'),
        ('STAFF', 'Staff', 'Operational access'),
        ('PUBLIC', 'Public', 'Restricted access')
) AS v(code, name, description)
WHERE c.code = 'DEMO'
  AND t.code = 'HQ';

-- =========================================
-- 6. USER ROLE ASSIGNMENTS
-- =========================================

INSERT INTO user_roles
    (user_id, tenant_id, role_id)
SELECT u.id, r.tenant_id, r.id
FROM (
    VALUES
        ('admin@example.com', 'ADMIN'),
        ('staff@example.com', 'STAFF'),
        ('public@example.com', 'PUBLIC')
) AS v(email, role_code)
JOIN users u ON u.email = v.email
JOIN roles r ON r.code = v.role_code
JOIN tenants t ON t.id = r.tenant_id
JOIN clients c ON c.id = t.client_id
WHERE c.code = 'DEMO'
  AND t.code = 'HQ';

-- =========================================
-- 7. PROFILE CATEGORIES
-- =========================================

INSERT INTO profile_categories
    (code, name, description)
VALUES
    ('MNP', 'Menu Profile', 'Navigation access'),
    ('RPTP', 'Report Profile', 'Report configuration'),
    ('STP', 'Setup Profile', 'Setup configuration');

-- =========================================
-- 8. PROFILES
-- =========================================

INSERT INTO profiles
    (tenant_id, category_code, code, name)
SELECT t.id, v.category_code, v.code, v.name
FROM tenants t
JOIN clients c ON c.id = t.client_id
CROSS JOIN (
    VALUES
        ('MNP', 'COMMON_MENU', 'Common Menu'),
        ('MNP', 'STAFF_MENU', 'Staff Menu'),
        ('MNP', 'ADMIN_MENU', 'Admin Menu'),
        ('MNP', 'PUBLIC_MENU', 'Public Menu'),
        ('RPTP', 'INTERNAL_REPORTS', 'Internal Reports'),
        ('STP', 'ADMIN_SETUP', 'Admin Setup')
) AS v(category_code, code, name)
WHERE c.code = 'DEMO'
  AND t.code = 'HQ';

-- =========================================
-- 9. ROLE PROFILE RELATIONSHIPS
-- =========================================

INSERT INTO role_profiles
    (tenant_id, role_id, profile_id)
SELECT r.tenant_id, r.id, p.id
FROM (
    VALUES
        ('ADMIN', 'COMMON_MENU'),
        ('ADMIN', 'STAFF_MENU'),
        ('ADMIN', 'ADMIN_MENU'),
        ('ADMIN', 'INTERNAL_REPORTS'),
        ('ADMIN', 'ADMIN_SETUP'),

        ('STAFF', 'COMMON_MENU'),
        ('STAFF', 'STAFF_MENU'),
        ('STAFF', 'INTERNAL_REPORTS'),

        ('PUBLIC', 'COMMON_MENU'),
        ('PUBLIC', 'PUBLIC_MENU')
) AS v(role_code, profile_code)
JOIN roles r ON r.code = v.role_code
JOIN profiles p
    ON p.code = v.profile_code
   AND p.tenant_id = r.tenant_id
JOIN tenants t ON t.id = r.tenant_id
JOIN clients c ON c.id = t.client_id
WHERE c.code = 'DEMO'
  AND t.code = 'HQ';

-- =========================================
-- 10. MENU ITEMS
-- =========================================

INSERT INTO menu_items
    (code, name, route_path, icon, sort_order)
VALUES
    (
        'DASHBOARD', 'Dashboard',
        '/dashboard', 'layout-dashboard', 10
    ),
    (
        'USERS', 'User Management',
        '/users', 'users', 20
    ),
    (
        'REPORTS', 'Reports',
        '/reports', 'chart-bar', 30
    ),
    (
        'SETTINGS', 'Settings',
        '/settings', 'settings', 40
    ),
    (
        'ROLES', 'Role Management',
        '/roles', 'shield-check', 50
    ),
    (
        'MASTER_DATA', 'Master Data',
        '/master-data', 'database', 60
    ),
    (
        'PUBLIC_REPORTS', 'Public Reports',
        '/public-reports', 'file-text', 70
    );

-- =========================================
-- 11. PROFILE MENU RELATIONSHIPS
-- =========================================

INSERT INTO profile_menus (profile_id, menu_id)
SELECT p.id, m.id
FROM (
    VALUES
        ('COMMON_MENU', 'DASHBOARD'),
        ('STAFF_MENU', 'USERS'),
        ('STAFF_MENU', 'REPORTS'),
        ('ADMIN_MENU', 'SETTINGS'),
        ('ADMIN_MENU', 'ROLES'),
        ('ADMIN_MENU', 'MASTER_DATA'),
        ('PUBLIC_MENU', 'PUBLIC_REPORTS')
) AS v(profile_code, menu_code)
JOIN profiles p ON p.code = v.profile_code
JOIN menu_items m ON m.code = v.menu_code
JOIN tenants t ON t.id = p.tenant_id
JOIN clients c ON c.id = t.client_id
WHERE c.code = 'DEMO'
  AND t.code = 'HQ';

-- =========================================
-- 12. OBJECTS
-- =========================================

INSERT INTO objects (code, name, description)
VALUES
    ('DASHBOARD', 'Dashboard', 'Dashboard data'),
    ('USERS', 'Users', 'User management operations'),
    ('REPORTS', 'Reports', 'Internal report operations'),
    ('SETTINGS', 'Settings', 'Application configuration'),
    ('ROLES', 'Roles', 'Role management operations'),
    ('MASTER_DATA', 'Master Data', 'Master data operations'),
    ('PUBLIC_REPORTS', 'Public Reports', 'Public report data');

-- =========================================
-- 13. ROLE OBJECT PERMISSIONS
-- =========================================

INSERT INTO role_object_permissions (
    tenant_id,
    role_id,
    object_id,
    can_create,
    can_read,
    can_update,
    can_delete
)
SELECT
    r.tenant_id,
    r.id,
    o.id,
    v.can_create,
    v.can_read,
    v.can_update,
    v.can_delete
FROM (
    VALUES
        ('ADMIN', 'DASHBOARD',
            FALSE, TRUE, FALSE, FALSE),
        ('ADMIN', 'USERS',
            TRUE, TRUE, TRUE, TRUE),
        ('ADMIN', 'REPORTS',
            TRUE, TRUE, TRUE, TRUE),
        ('ADMIN', 'SETTINGS',
            FALSE, TRUE, TRUE, FALSE),
        ('ADMIN', 'ROLES',
            TRUE, TRUE, TRUE, TRUE),
        ('ADMIN', 'MASTER_DATA',
            TRUE, TRUE, TRUE, TRUE),

        ('STAFF', 'DASHBOARD',
            FALSE, TRUE, FALSE, FALSE),
        ('STAFF', 'USERS',
            FALSE, TRUE, FALSE, FALSE),
        ('STAFF', 'REPORTS',
            FALSE, TRUE, FALSE, FALSE),

        ('PUBLIC', 'DASHBOARD',
            FALSE, TRUE, FALSE, FALSE),
        ('PUBLIC', 'PUBLIC_REPORTS',
            FALSE, TRUE, FALSE, FALSE)
) AS v(
    role_code,
    object_code,
    can_create,
    can_read,
    can_update,
    can_delete
)
JOIN roles r ON r.code = v.role_code
JOIN objects o ON o.code = v.object_code
JOIN tenants t ON t.id = r.tenant_id
JOIN clients c ON c.id = t.client_id
WHERE c.code = 'DEMO'
  AND t.code = 'HQ';

COMMIT;
