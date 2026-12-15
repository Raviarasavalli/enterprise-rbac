BEGIN;

GRANT INSERT, UPDATE
ON rbac.roles,
   rbac.profiles,
   rbac.profile_categories,
   rbac.menu_items,
   rbac.objects
TO rbac_app;

GRANT INSERT, DELETE
ON rbac.role_profiles,
   rbac.profile_menus
TO rbac_app;

GRANT INSERT, UPDATE, DELETE
ON rbac.role_object_permissions
TO rbac_app;

GRANT DELETE
ON rbac.user_roles
TO rbac_app;

GRANT UPDATE (
    full_name,
    is_active
)
ON rbac.users
TO rbac_app;

GRANT UPDATE (is_active)
ON rbac.user_tenants
TO rbac_app;

GRANT USAGE ON ALL SEQUENCES
IN SCHEMA rbac
TO rbac_app;

COMMIT;