
BEGIN;

CREATE SCHEMA rbac AUTHORIZATION rbac_owner;

SET LOCAL search_path TO rbac, public;

-- =========================================
-- 1. CLIENTS
-- =========================================

CREATE TABLE clients (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================
-- 2. TENANTS
-- =========================================

CREATE TABLE tenants (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    client_id BIGINT NOT NULL
        REFERENCES clients(id) ON DELETE RESTRICT,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_tenant_client_code
        UNIQUE (client_id, code)
);

-- =========================================
-- 3. USERS
-- =========================================

CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_user_email_lowercase
        CHECK (email = LOWER(BTRIM(email))),

    CONSTRAINT chk_user_email_format
        CHECK (POSITION('@' IN email) > 1),

    CONSTRAINT chk_user_name
        CHECK (BTRIM(full_name) <> ''),

    CONSTRAINT chk_password_hash
        CHECK (BTRIM(password_hash) <> '')
);

-- =========================================
-- 4. USER TENANT RELATIONSHIP
-- =========================================

CREATE TABLE user_tenants (
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    tenant_id BIGINT NOT NULL
        REFERENCES tenants(id) ON DELETE RESTRICT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, tenant_id)
);

-- =========================================
-- 5. ROLES
-- =========================================

CREATE TABLE roles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL
        REFERENCES tenants(id) ON DELETE RESTRICT,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_role_tenant_code
        UNIQUE (tenant_id, code),

    CONSTRAINT uq_role_tenant_id
        UNIQUE (tenant_id, id)
);

-- =========================================
-- 6. USER ROLE RELATIONSHIP
-- =========================================

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL,
    tenant_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, tenant_id, role_id),

    CONSTRAINT fk_user_role_membership
        FOREIGN KEY (user_id, tenant_id)
        REFERENCES user_tenants(user_id, tenant_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_user_role_tenant_role
        FOREIGN KEY (tenant_id, role_id)
        REFERENCES roles(tenant_id, id)
        ON DELETE RESTRICT
);

-- =========================================
-- 7. PROFILE CATEGORIES
-- =========================================

CREATE TABLE profile_categories (
    code VARCHAR(10) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

-- =========================================
-- 8. PROFILES
-- =========================================

CREATE TABLE profiles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL
        REFERENCES tenants(id) ON DELETE RESTRICT,
    category_code VARCHAR(10) NOT NULL
        REFERENCES profile_categories(code)
        ON DELETE RESTRICT,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_profile_tenant_code
        UNIQUE (tenant_id, code),

    CONSTRAINT uq_profile_tenant_id
        UNIQUE (tenant_id, id),

    CONSTRAINT uq_profile_category_id
        UNIQUE (id, category_code)
);

-- =========================================
-- 9. ROLE PROFILE RELATIONSHIP
-- =========================================

CREATE TABLE role_profiles (
    tenant_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    profile_id BIGINT NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (tenant_id, role_id, profile_id),

    CONSTRAINT fk_role_profile_role
        FOREIGN KEY (tenant_id, role_id)
        REFERENCES roles(tenant_id, id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_role_profile_profile
        FOREIGN KEY (tenant_id, profile_id)
        REFERENCES profiles(tenant_id, id)
        ON DELETE RESTRICT
);

-- =========================================
-- 10. MENU ITEMS
-- =========================================

CREATE TABLE menu_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    route_path VARCHAR(200) NOT NULL UNIQUE,
    icon VARCHAR(100),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_menu_sort_order
        CHECK (sort_order >= 0),

    CONSTRAINT chk_menu_route
        CHECK (LEFT(route_path, 1) = '/')
);

-- =========================================
-- 11. PROFILE MENU RELATIONSHIP
-- =========================================

CREATE TABLE profile_menus (
    profile_id BIGINT NOT NULL,
    menu_id BIGINT NOT NULL
        REFERENCES menu_items(id) ON DELETE RESTRICT,

    category_code VARCHAR(10) NOT NULL DEFAULT 'MNP',
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (profile_id, menu_id),

    CONSTRAINT chk_menu_profile_category
        CHECK (category_code = 'MNP'),

    CONSTRAINT fk_profile_menu_category
        FOREIGN KEY (profile_id, category_code)
        REFERENCES profiles(id, category_code)
        ON DELETE RESTRICT
);

-- =========================================
-- 12. OBJECTS
-- =========================================

CREATE TABLE objects (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================
-- 13. ROLE OBJECT PERMISSIONS
-- =========================================

CREATE TABLE role_object_permissions (
    tenant_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    object_id BIGINT NOT NULL
        REFERENCES objects(id) ON DELETE RESTRICT,

    can_create BOOLEAN NOT NULL DEFAULT FALSE,
    can_read BOOLEAN NOT NULL DEFAULT FALSE,
    can_update BOOLEAN NOT NULL DEFAULT FALSE,
    can_delete BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (tenant_id, role_id, object_id),

    CONSTRAINT fk_permission_role
        FOREIGN KEY (tenant_id, role_id)
        REFERENCES roles(tenant_id, id)
        ON DELETE RESTRICT
);

-- =========================================
-- 14. USER SESSIONS
-- =========================================

CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id BIGINT NOT NULL,
    tenant_id BIGINT NOT NULL,

    refresh_token_hash TEXT UNIQUE,
    ip_address INET,
    user_agent TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,

    CONSTRAINT fk_session_membership
        FOREIGN KEY (user_id, tenant_id)
        REFERENCES user_tenants(user_id, tenant_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_session_expiry
        CHECK (expires_at > created_at),

    CONSTRAINT chk_session_revoked
        CHECK (
            revoked_at IS NULL
            OR revoked_at >= created_at
        )
);

-- =========================================
-- INDEXES
-- =========================================

CREATE INDEX idx_user_tenants_tenant
    ON user_tenants(tenant_id);

CREATE INDEX idx_user_roles_role
    ON user_roles(tenant_id, role_id);

CREATE INDEX idx_profiles_category
    ON profiles(category_code);

CREATE INDEX idx_role_profiles_profile
    ON role_profiles(tenant_id, profile_id);

CREATE INDEX idx_profile_menus_menu
    ON profile_menus(menu_id);

CREATE INDEX idx_permissions_object
    ON role_object_permissions(object_id);

CREATE INDEX idx_sessions_membership
    ON user_sessions(user_id, tenant_id);

CREATE INDEX idx_sessions_active_expiry
    ON user_sessions(expires_at)
    WHERE revoked_at IS NULL;

-- =========================================
-- AUTOMATIC UPDATED_AT FUNCTION
-- =========================================

CREATE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_clients_updated_at
BEFORE UPDATE ON clients
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_tenants_updated_at
BEFORE UPDATE ON tenants
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_roles_updated_at
BEFORE UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_menus_updated_at
BEFORE UPDATE ON menu_items
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_objects_updated_at
BEFORE UPDATE ON objects
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_permissions_updated_at
BEFORE UPDATE ON role_object_permissions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
