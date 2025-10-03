-- ===================================================================
-- PERBAIKAN DATABASE SCHEMA - HAPUS FOREIGN KEY YANG BERMASALAH
-- ===================================================================

USE license_app;

-- Drop foreign key constraint yang bermasalah
ALTER TABLE activations DROP FOREIGN KEY activations_ibfk_2;

-- Atau jika tabel sudah ada tapi bermasalah, hapus dan buat ulang
DROP TABLE IF EXISTS activations;

-- Buat ulang tabel activations tanpa foreign key ke license_key
CREATE TABLE activations (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    license_id CHAR(36) NOT NULL,
    license_key VARCHAR(255) NOT NULL, -- Kolom biasa, bukan foreign key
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
    -- Hapus foreign key ke license_key untuk menghindari masalah
);

-- Buat ulang indexes
CREATE INDEX idx_activations_license_id ON activations(license_id);
CREATE INDEX idx_activations_license_key ON activations(license_key);
CREATE INDEX idx_activations_device_fingerprint ON activations(device_fingerprint);

-- Tampilkan struktur tabel untuk verifikasi
DESCRIBE activations;