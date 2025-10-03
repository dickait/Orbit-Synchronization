-- ===================================================================
-- CELESTIA KEY DATABASE SETUP untuk OrSync
-- Script untuk membuat database dan sample data
-- ===================================================================

-- Buat database license_app
CREATE DATABASE IF NOT EXISTS license_app;
USE license_app;

-- ===================================================================
-- TABEL PRODUCTS
-- ===================================================================
CREATE TABLE IF NOT EXISTS products (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(255) NOT NULL UNIQUE,
    intelectual_certificate VARCHAR(255),
    published_date DATE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===================================================================
-- TABEL CONTRIBUTORS  
-- ===================================================================
CREATE TABLE IF NOT EXISTS contributors (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    product_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    affiliation VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_contributor_per_product (product_id, email)
);

-- ===================================================================
-- TABEL USERS
-- ===================================================================
CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    full_name VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    institution VARCHAR(255),
    country VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===================================================================
-- TABEL LICENSES
-- ===================================================================
CREATE TABLE IF NOT EXISTS licenses (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    product_id CHAR(36) NOT NULL,
    user_id CHAR(36) NOT NULL,
    license_key VARCHAR(255) NOT NULL UNIQUE,
    status ENUM('inactive', 'active', 'expired', 'revoked') NOT NULL DEFAULT 'inactive',
    max_activations INT NOT NULL DEFAULT 1,
    valid_until TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===================================================================
-- TABEL ACTIVATIONS
-- ===================================================================
CREATE TABLE IF NOT EXISTS activations (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    license_id CHAR(36) NOT NULL,
    license_key VARCHAR(255) NOT NULL, -- Tambah kolom ini untuk memudahkan query
    device_fingerprint VARCHAR(255) NOT NULL,
    device_name VARCHAR(255),
    app_name VARCHAR(255),
    app_version VARCHAR(255),
    platform VARCHAR(100),
    arch VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    deactivation_reason TEXT NULL,
    activated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_verified TIMESTAMP NULL,
    deactivated_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE CASCADE,
    FOREIGN KEY (license_key) REFERENCES licenses(license_key) ON DELETE CASCADE
);

-- ===================================================================
-- INDEXES untuk optimasi performa
-- ===================================================================
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_contributors_product_id ON contributors(product_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_licenses_user_id ON licenses(user_id);
CREATE INDEX idx_licenses_product_id ON licenses(product_id);
CREATE INDEX idx_licenses_key ON licenses(license_key);
CREATE INDEX idx_activations_license_id ON activations(license_id);
CREATE INDEX idx_activations_license_key ON activations(license_key);
CREATE INDEX idx_activations_device_fingerprint ON activations(device_fingerprint);

-- ===================================================================
-- SAMPLE DATA untuk TESTING
-- ===================================================================

-- Insert sample product (OrSync)
INSERT INTO products (id, name, intelectual_certificate, published_date, description) VALUES 
(UUID(), 'OrSync', 'CERT-2025-ORSYNC-001', '2025-01-01', 'Orbit Synchronization - Advanced Satellite Tracking and Antenna Control System');

-- Insert sample users
INSERT INTO users (id, full_name, email, institution, country) VALUES 
(UUID(), 'John Doe', 'john.doe@example.com', 'Space Research Institute', 'Indonesia'),
(UUID(), 'Jane Smith', 'jane.smith@university.edu', 'University of Technology', 'Indonesia'),
(UUID(), 'Developer Test', 'dev@test.com', 'Development Team', 'Indonesia');

-- Get product and user IDs for license creation
SET @product_id = (SELECT id FROM products WHERE name = 'OrSync' LIMIT 1);
SET @user1_id = (SELECT id FROM users WHERE email = 'john.doe@example.com' LIMIT 1);
SET @user2_id = (SELECT id FROM users WHERE email = 'jane.smith@university.edu' LIMIT 1);
SET @user3_id = (SELECT id FROM users WHERE email = 'dev@test.com' LIMIT 1);

-- Insert sample licenses
INSERT INTO licenses (id, product_id, user_id, license_key, status, max_activations, valid_until) VALUES 
(UUID(), @product_id, @user1_id, 'ORSY-2025-DEMO-0001', 'active', 2, '2025-12-31 23:59:59'),
(UUID(), @product_id, @user2_id, 'ORSY-2025-DEMO-0002', 'active', 1, '2025-06-30 23:59:59'),
(UUID(), @product_id, @user3_id, 'ORSY-2025-TEST-0001', 'active', 3, NULL), -- Unlimited time for development
(UUID(), @product_id, @user1_id, 'ORSY-2025-EXPR-0001', 'expired', 1, '2024-12-31 23:59:59'); -- Expired license for testing

-- Insert contributors for OrSync
INSERT INTO contributors (id, product_id, name, email, affiliation) VALUES 
(UUID(), @product_id, 'Dick Aryo', 'dick@orsync.com', 'OrSync Development Team'),
(UUID(), @product_id, 'BRIN Team', 'contact@brin.go.id', 'Badan Riset dan Inovasi Nasional');

-- ===================================================================
-- TAMPILKAN SAMPLE DATA
-- ===================================================================

SELECT '=== PRODUCTS ===' as Info;
SELECT * FROM products;

SELECT '=== USERS ===' as Info;
SELECT * FROM users;

SELECT '=== LICENSES ===' as Info;
SELECT 
    l.license_key,
    p.name as product_name,
    u.full_name as user_name,
    u.email as user_email,
    l.status,
    l.max_activations,
    l.valid_until,
    l.created_at
FROM licenses l
JOIN products p ON l.product_id = p.id
JOIN users u ON l.user_id = u.id
ORDER BY l.created_at DESC;

SELECT '=== CONTRIBUTORS ===' as Info;
SELECT 
    c.name,
    c.email,
    c.affiliation,
    p.name as product_name
FROM contributors c
JOIN products p ON c.product_id = p.id;

-- ===================================================================
-- NOTES untuk DEVELOPMENT
-- ===================================================================
/*
TESTING LICENSE KEYS yang bisa digunakan:
1. ORSY-2025-DEMO-0001 - Valid sampai 31 Des 2025, max 2 aktivasi
2. ORSY-2025-DEMO-0002 - Valid sampai 30 Jun 2025, max 1 aktivasi  
3. ORSY-2025-TEST-0001 - Unlimited time, max 3 aktivasi (untuk development)
4. ORSY-2025-EXPR-0001 - Expired (untuk testing expired license)

CARA CONNECT dari OrSync:
- Host: 127.0.0.1
- Port: 3306
- User: root
- Password: semangka
- Database: license_app

UNTUK TESTING:
1. Jalankan aplikasi OrSync
2. Masukkan salah satu license key di atas
3. Sistem akan melakukan hardware fingerprinting dan aktivasi
4. License akan tersimpan lokal dan dapat diverifikasi offline

UNTUK PRODUCTION:
- Ganti license keys dengan yang real
- Set expiry dates sesuai subscription
- Implement payment integration
- Add email notification system
- Enhance security measures
*/