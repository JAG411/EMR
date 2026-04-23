-- Seed system roles
INSERT OR IGNORE INTO role (id, name, description, is_system, created_at, updated_at)
VALUES
  ('role_admin',  'admin',  'Full access',   1, unixepoch(), unixepoch()),
  ('role_staff',  'staff',  'Staff access',  1, unixepoch(), unixepoch()),
  ('role_parent', 'parent', 'Parent access', 1, unixepoch(), unixepoch());

-- Seed permissions
INSERT OR IGNORE INTO permission (id, name, resource, action, created_at)
VALUES
  ('perm_forms_read',       'forms:read',       'forms', 'read',   unixepoch()),
  ('perm_forms_write',      'forms:write',      'forms', 'write',  unixepoch()),
  ('perm_forms_delete',     'forms:delete',     'forms', 'delete', unixepoch()),
  ('perm_roles_read',       'roles:read',       'roles', 'read',   unixepoch()),
  ('perm_roles_write',      'roles:write',      'roles', 'write',  unixepoch()),
  ('perm_roles_delete',     'roles:delete',     'roles', 'delete', unixepoch());

-- Seed role-permission assignments
INSERT OR IGNORE INTO role_permission (role_id, permission_id) VALUES
  -- admin gets everything
  ('role_admin',  'perm_forms_read'),
  ('role_admin',  'perm_forms_write'),
  ('role_admin',  'perm_forms_delete'),
  ('role_admin',  'perm_roles_read'),
  ('role_admin',  'perm_roles_write'),
  ('role_admin',  'perm_roles_delete'),
  -- staff gets forms only
  ('role_staff',  'perm_forms_read'),
  ('role_staff',  'perm_forms_write'),
  ('role_staff',  'perm_forms_delete'),
  -- parent gets forms write only
  ('role_parent', 'perm_forms_write');

-- Migrate existing users from old role names to new role IDs
UPDATE user SET role = 'role_admin'  WHERE role = 'admin';
UPDATE user SET role = 'role_staff'  WHERE role = 'staff';
UPDATE user SET role = 'role_parent' WHERE role = 'parent';

-- Seed test users (one per role)
-- Passwords are set via the auth flow after seeding:
--   admin/staff: request a magic link at /login
--   parent:      sign up at /signup (email + 6-digit PIN)
INSERT OR IGNORE INTO user (id, name, email, email_verified, role, created_at, updated_at)
VALUES
  ('user_admin',  'Admin User',  'jamil.ag@btinternet.com',  1, 'role_admin',  unixepoch(), unixepoch()),
  ('user_staff',  'Staff User',  'staff@test.com',  1, 'role_staff',  unixepoch(), unixepoch()),
  ('user_parent', 'Parent User', 'parent@test.com', 1, 'role_parent', unixepoch(), unixepoch());
