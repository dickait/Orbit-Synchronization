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
