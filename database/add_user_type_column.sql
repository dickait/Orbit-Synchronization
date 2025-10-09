-- ===================================================================
-- ADD USER_TYPE COLUMN TO USERS TABLE
-- ===================================================================

USE license_app;

-- Add user_type column to users table
ALTER TABLE users ADD COLUMN user_type VARCHAR(50) DEFAULT 'Standard' AFTER institution;

-- Update existing users with default user_type
UPDATE users SET user_type = 'Standard' WHERE user_type IS NULL;

-- Show updated table structure
DESCRIBE users;

-- Show updated users data
SELECT id, full_name, email, institution, user_type, country FROM users;

-- ===================================================================
-- NOTES
-- ===================================================================
/*
Kolom user_type ditambahkan dengan nilai default 'Standard'.
Tipe data yang mungkin:
- 'Standard' - User biasa
- 'Premium' - User premium
- 'Enterprise' - User enterprise
- 'Free Trial' - User trial
- 'Developer' - User developer
- etc.

Untuk mengupdate user_type secara manual:
UPDATE users SET user_type = 'Premium' WHERE email = 'john.doe@example.com';
*/