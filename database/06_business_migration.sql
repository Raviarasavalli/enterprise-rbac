BEGIN;

-- Prevent concurrent role changes during migration.
LOCK TABLE rbac.user_roles
IN ACCESS EXCLUSIVE MODE;

-- Stop safely if existing users have multiple roles
-- within the same tenant.
DO $$
BEGIN
    IF EXISTS (
        SELECT user_id, tenant_id
        FROM rbac.user_roles
        GROUP BY user_id, tenant_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Resolve existing multiple role assignments first';
    END IF;
END;
$$;

-- Enforce one role per user per tenant.
CREATE UNIQUE INDEX IF NOT EXISTS
    uq_user_roles_user_tenant
ON rbac.user_roles (
    user_id,
    tenant_id
);

-- Staff receives Update permission on Users.
UPDATE rbac.role_object_permissions rop
SET can_update = TRUE
FROM rbac.roles r,
     rbac.objects o,
     rbac.tenants t,
     rbac.clients c
WHERE rop.role_id = r.id
  AND rop.tenant_id = r.tenant_id
  AND rop.object_id = o.id
  AND r.tenant_id = t.id
  AND t.client_id = c.id
  AND c.code = 'DEMO'
  AND t.code = 'HQ'
  AND r.code = 'STAFF'
  AND o.code = 'USERS';

-- Improve tenant-scoped user listing.
CREATE INDEX IF NOT EXISTS
    idx_user_tenants_tenant_user
ON rbac.user_tenants (
    tenant_id,
    user_id
);

-- Improve menu hierarchy queries.
CREATE INDEX IF NOT EXISTS
    idx_menu_items_parent_order
ON rbac.menu_items (
    parent_id,
    display_order
);

COMMIT;