-- 011: Seed super admin
-- Password: Admin@1212 (bcrypt hashed)
INSERT INTO users (full_name, email, phone, password_hash, role, is_active, is_email_verified)
VALUES (
    'System Super Admin',
    'superadmin@houserent.et',
    '+251911000000',
    '$2a$10$HSoRwbn7GmvHRW59jFIJVOvrLZI5rbP2cXfXVPJcaGDaJYpOkH5u2',
    'super_admin',
    TRUE,
    TRUE
)
ON CONFLICT (email) DO NOTHING;
