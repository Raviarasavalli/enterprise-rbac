BEGIN;

GRANT INSERT ON
    rbac.users,
    rbac.user_tenants,
    rbac.user_roles,
    rbac.user_sessions
TO rbac_app;

GRANT UPDATE (revoked_at)
ON rbac.user_sessions
TO rbac_app;

GRANT USAGE ON SEQUENCE
    rbac.users_id_seq
TO rbac_app;

COMMIT;