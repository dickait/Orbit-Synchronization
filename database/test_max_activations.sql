-- ===================================================================
-- TEST MAX ACTIVATIONS SCENARIO
-- ===================================================================
-- Script untuk testing scenario maximum activations limit

USE license_app;

-- ===================================================================
-- 1. INSERT TEST PRODUCT
-- ===================================================================
INSERT INTO products (id, name, description) VALUES 
('test-product-001', 'OrSync Test Product', 'Product for testing max activations limit')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- ===================================================================
-- 2. INSERT TEST USER
-- ===================================================================
INSERT INTO users (id, full_name, email, institution) VALUES 
('test-user-001', 'Test User', 'test@example.com', 'Test Institution')
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

-- ===================================================================
-- 3. INSERT TEST LICENSE (with max_activations = 2)
-- ===================================================================
INSERT INTO licenses (id, product_id, user_id, license_key, status, max_activations, valid_until) VALUES 
('test-license-001', 'test-product-001', 'test-user-001', 'TEST-1234-ABCD-EFGH', 'inactive', 2, '2025-12-31 23:59:59')
ON DUPLICATE KEY UPDATE 
    status = VALUES(status),
    max_activations = VALUES(max_activations),
    valid_until = VALUES(valid_until);

-- ===================================================================
-- 4. INSERT TEST ACTIVATIONS (2 active activations to reach max)
-- ===================================================================
-- Device 1 (active)
INSERT INTO activations (id, license_id, hardware_id, motherboard_serial, mac_address, is_active) VALUES 
('test-activation-001', 'test-license-001', UNHEX('ABCD1234567890ABCD1234567890ABCD12345678'), 'Device-1', 'AA:BB:CC:DD:EE:01', 1)
ON DUPLICATE KEY UPDATE is_active = VALUES(is_active);

-- Device 2 (active)
INSERT INTO activations (id, license_id, hardware_id, motherboard_serial, mac_address, is_active) VALUES 
('test-activation-002', 'test-license-001', UNHEX('EFGH5678901234EFGH5678901234EFGH56789012'), 'Device-2', 'AA:BB:CC:DD:EE:02', 1)
ON DUPLICATE KEY UPDATE is_active = VALUES(is_active);

-- ===================================================================
-- 5. VERIFY TEST DATA
-- ===================================================================
SELECT 
    l.license_key,
    l.status,
    l.max_activations,
    l.valid_until,
    p.name as product_name,
    u.full_name as user_name,
    (SELECT COUNT(*) FROM activations WHERE license_id = l.id AND is_active = 1) as current_activations
FROM licenses l
LEFT JOIN products p ON l.product_id = p.id
LEFT JOIN users u ON l.user_id = u.id
WHERE l.license_key = 'TEST-1234-ABCD-EFGH';

-- Show all activations for this license
SELECT 
    a.id,
    a.motherboard_serial,
    a.mac_address,
    a.is_active,
    a.created_at
FROM activations a
JOIN licenses l ON a.license_id = l.id
WHERE l.license_key = 'TEST-1234-ABCD-EFGH'
ORDER BY a.created_at;

-- ===================================================================
-- NOTES FOR TESTING:
-- ===================================================================
-- 1. License Key: TEST-1234-ABCD-EFGH
-- 2. Status: inactive (will be changed to active during activation)
-- 3. Max Activations: 2
-- 4. Current Active Activations: 2
-- 5. Expected Result: Cannot activate on new device (max reached)
-- 
-- TO TEST:
-- 1. Try to activate with license key: TEST-1234-ABCD-EFGH
-- 2. Should receive error: "Maximum activations reached (2/2)"
-- 3. To allow activation, deactivate one device:
--    UPDATE activations SET is_active = 0 WHERE id = 'test-activation-001';
-- ===================================================================
