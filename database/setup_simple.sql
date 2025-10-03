-- ===================================================================
-- SIMPLE DATABASE SETUP - OrSync License System
-- ===================================================================

-- Create database
CREATE DATABASE IF NOT EXISTS license_app;
USE license_app;

-- Drop existing tables to ensure clean setup
DROP TABLE IF EXISTS activations;
DROP TABLE IF EXISTS licenses; 
DROP TABLE IF EXISTS contributors;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS users;

-- ===================================================================
-- PRODUCTS TABLE
-- ===================================================================
CREATE TABLE products (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(255) NOT NULL UNIQUE,
    intelectual_certificate VARCHAR(255),
    published_date DATE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===================================================================
-- USERS TABLE
-- ===================================================================
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    full_name VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    institution VARCHAR(255),
    country VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===================================================================
-- LICENSES TABLE
-- ===================================================================
CREATE TABLE licenses (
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
-- ACTIVATIONS TABLE (Simplified)
-- ===================================================================
CREATE TABLE activations (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    license_id CHAR(36) NOT NULL,
    license_key VARCHAR(255) NOT NULL, -- Redundant but useful for queries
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
    FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE CASCADE
);

-- ===================================================================
-- CONTRIBUTORS TABLE
-- ===================================================================
CREATE TABLE contributors (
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
-- INDEXES
-- ===================================================================
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_licenses_key ON licenses(license_key);
CREATE INDEX idx_licenses_user_id ON licenses(user_id);
CREATE INDEX idx_licenses_product_id ON licenses(product_id);
CREATE INDEX idx_activations_license_id ON activations(license_id);
CREATE INDEX idx_activations_license_key ON activations(license_key);
CREATE INDEX idx_activations_device_fingerprint ON activations(device_fingerprint);
CREATE INDEX idx_contributors_product_id ON contributors(product_id);

-- ===================================================================
-- SAMPLE DATA
-- ===================================================================

-- Insert OrSync product
INSERT INTO products (id, name, intelectual_certificate, published_date, description) VALUES 
('550e8400-e29b-41d4-a716-446655440001', 'OrSync', 'CERT-2025-ORSYNC-001', '2025-01-01', 'Orbit Synchronization - Advanced Satellite Tracking and Antenna Control System');

-- Insert sample users
INSERT INTO users (id, full_name, email, institution, country) VALUES 
('550e8400-e29b-41d4-a716-446655440002', 'John Doe', 'john.doe@example.com', 'Space Research Institute', 'Indonesia'),
('550e8400-e29b-41d4-a716-446655440003', 'Jane Smith', 'jane.smith@university.edu', 'University of Technology', 'Indonesia'),
('550e8400-e29b-41d4-a716-446655440004', 'Developer Test', 'dev@test.com', 'Development Team', 'Indonesia');

-- Insert sample licenses
INSERT INTO licenses (id, product_id, user_id, license_key, status, max_activations, valid_until) VALUES 
('550e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 'ORSY-2025-DEMO-0001', 'active', 2, '2025-12-31 23:59:59'),
('550e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440003', 'ORSY-2025-DEMO-0002', 'active', 1, '2025-06-30 23:59:59'),
('550e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440004', 'ORSY-2025-TEST-0001', 'active', 3, NULL),
('550e8400-e29b-41d4-a716-446655440008', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 'ORSY-2025-EXPR-0001', 'expired', 1, '2024-12-31 23:59:59'),
('550e8400-e29b-41d4-a716-446655440009', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440004', '456B-8EE0-F5C7-836F', 'active', 2, '2025-12-31 23:59:59');

-- Insert contributors
INSERT INTO contributors (id, product_id, name, email, affiliation) VALUES 
('550e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440001', 'Dick Aryo', 'dick@orsync.com', 'OrSync Development Team'),
('550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440001', 'BRIN Team', 'contact@brin.go.id', 'Badan Riset dan Inovasi Nasional');

-- ===================================================================
-- VERIFY DATA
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

-- Show table structures
DESCRIBE licenses;
DESCRIBE activations;