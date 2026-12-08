-- Multi-School ERP Row-Level Security (RLS) Setup
-- Executed with owner privileges (DIRECT_URL) after Prisma migrations.

-- Helper functions for reading transaction-scoped GUCs safely
CREATE OR REPLACE FUNCTION app_current_school_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_school_id', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION app_is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(current_setting('app.is_platform_admin', true), '') = 'true';
$$;

CREATE OR REPLACE FUNCTION app_is_registration_flow()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(current_setting('app.registration_flow', true), '') = 'true';
$$;

CREATE OR REPLACE FUNCTION app_auth_email()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.auth_email', true), '');
$$;

CREATE OR REPLACE FUNCTION app_auth_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.auth_user_id', true), '')::uuid;
$$;

-- Ensure least-privilege runtime role `erp_app` has table/sequence grants
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'erp_app') THEN
    GRANT USAGE ON SCHEMA public TO erp_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO erp_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO erp_app;
    GRANT EXECUTE ON FUNCTION
      app_current_school_id(),
      app_is_platform_admin(),
      app_is_registration_flow(),
      app_auth_email(),
      app_auth_user_id()
    TO erp_app;
  END IF;
END
$$;

-- 1. schools
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE schools FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS schools_select_policy ON schools;
DROP POLICY IF EXISTS schools_insert_policy ON schools;
DROP POLICY IF EXISTS schools_update_policy ON schools;
DROP POLICY IF EXISTS schools_delete_policy ON schools;

CREATE POLICY schools_select_policy ON schools
  FOR SELECT
  USING (app_is_platform_admin() OR id = app_current_school_id());

CREATE POLICY schools_insert_policy ON schools
  FOR INSERT
  WITH CHECK (
    app_is_platform_admin()
    OR (app_is_registration_flow() AND id = app_current_school_id())
  );

CREATE POLICY schools_update_policy ON schools
  FOR UPDATE
  USING (app_is_platform_admin() OR id = app_current_school_id())
  WITH CHECK (app_is_platform_admin() OR id = app_current_school_id());

CREATE POLICY schools_delete_policy ON schools
  FOR DELETE
  USING (app_is_platform_admin());

-- 2. users
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS users_select_policy ON users;
DROP POLICY IF EXISTS users_insert_policy ON users;
DROP POLICY IF EXISTS users_update_policy ON users;
DROP POLICY IF EXISTS users_delete_policy ON users;

CREATE POLICY users_select_policy ON users
  FOR SELECT
  USING (
    app_is_platform_admin()
    OR school_id = app_current_school_id()
    OR email = app_auth_email()
    OR id = app_auth_user_id()
  );

CREATE POLICY users_insert_policy ON users
  FOR INSERT
  WITH CHECK (
    app_is_platform_admin()
    OR school_id = app_current_school_id()
    OR (app_is_registration_flow() AND school_id = app_current_school_id())
  );

CREATE POLICY users_update_policy ON users
  FOR UPDATE
  USING (
    app_is_platform_admin()
    OR school_id = app_current_school_id()
    OR id = app_auth_user_id()
  )
  WITH CHECK (
    app_is_platform_admin()
    OR school_id = app_current_school_id()
    OR id = app_auth_user_id()
  );

CREATE POLICY users_delete_policy ON users
  FOR DELETE
  USING (app_is_platform_admin() OR school_id = app_current_school_id());

-- 3. user_sessions
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_sessions_isolation_policy ON user_sessions;

CREATE POLICY user_sessions_isolation_policy ON user_sessions
  FOR ALL
  USING (
    app_is_platform_admin()
    OR school_id = app_current_school_id()
    OR user_id = app_auth_user_id()
  )
  WITH CHECK (
    app_is_platform_admin()
    OR school_id = app_current_school_id()
    OR user_id = app_auth_user_id()
  );

-- 4. user_roles
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_roles_isolation_policy ON user_roles;

CREATE POLICY user_roles_isolation_policy ON user_roles
  FOR ALL
  USING (
    app_is_platform_admin()
    OR school_id = app_current_school_id()
    OR user_id = app_auth_user_id()
  )
  WITH CHECK (
    app_is_platform_admin()
    OR school_id = app_current_school_id()
    OR (app_is_registration_flow() AND school_id = app_current_school_id())
  );

-- 5. roles (system templates have school_id IS NULL)
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS roles_select_policy ON roles;
DROP POLICY IF EXISTS roles_write_policy ON roles;

CREATE POLICY roles_select_policy ON roles
  FOR SELECT
  USING (
    app_is_platform_admin()
    OR school_id IS NULL
    OR school_id = app_current_school_id()
  );

CREATE POLICY roles_write_policy ON roles
  FOR ALL
  USING (app_is_platform_admin() OR school_id = app_current_school_id())
  WITH CHECK (app_is_platform_admin() OR school_id = app_current_school_id());

-- 6. Strict school_id tenant-owned tables
ALTER TABLE school_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_settings FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS school_settings_isolation_policy ON school_settings;
CREATE POLICY school_settings_isolation_policy ON school_settings
  FOR ALL
  USING (app_is_platform_admin() OR school_id = app_current_school_id())
  WITH CHECK (app_is_platform_admin() OR school_id = app_current_school_id());

ALTER TABLE school_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_domains FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS school_domains_isolation_policy ON school_domains;
CREATE POLICY school_domains_isolation_policy ON school_domains
  FOR ALL
  USING (app_is_platform_admin() OR school_id = app_current_school_id())
  WITH CHECK (app_is_platform_admin() OR school_id = app_current_school_id());

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS subscriptions_isolation_policy ON subscriptions;
CREATE POLICY subscriptions_isolation_policy ON subscriptions
  FOR ALL
  USING (app_is_platform_admin() OR school_id = app_current_school_id())
  WITH CHECK (app_is_platform_admin() OR school_id = app_current_school_id());

ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_payments FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS subscription_payments_isolation_policy ON subscription_payments;
CREATE POLICY subscription_payments_isolation_policy ON subscription_payments
  FOR ALL
  USING (app_is_platform_admin() OR school_id = app_current_school_id())
  WITH CHECK (app_is_platform_admin() OR school_id = app_current_school_id());

ALTER TABLE academic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_sessions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS academic_sessions_isolation_policy ON academic_sessions;
CREATE POLICY academic_sessions_isolation_policy ON academic_sessions
  FOR ALL
  USING (app_is_platform_admin() OR school_id = app_current_school_id())
  WITH CHECK (app_is_platform_admin() OR school_id = app_current_school_id());

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS audit_logs_isolation_policy ON audit_logs;
CREATE POLICY audit_logs_isolation_policy ON audit_logs
  FOR ALL
  USING (app_is_platform_admin() OR school_id = app_current_school_id())
  WITH CHECK (app_is_platform_admin() OR school_id = app_current_school_id());

-- 7. platform_audit_logs
ALTER TABLE platform_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_audit_logs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS platform_audit_logs_select_policy ON platform_audit_logs;
DROP POLICY IF EXISTS platform_audit_logs_insert_policy ON platform_audit_logs;

CREATE POLICY platform_audit_logs_select_policy ON platform_audit_logs
  FOR SELECT
  USING (
    app_is_platform_admin()
    OR (app_is_registration_flow() AND school_id = app_current_school_id())
  );

CREATE POLICY platform_audit_logs_insert_policy ON platform_audit_logs
  FOR INSERT
  WITH CHECK (
    app_is_platform_admin()
    OR (app_is_registration_flow() AND school_id = app_current_school_id())
  );
