# Panduan Instalasi & Setup License Feature

## 📦 Installation Steps

### 1. **Dependencies Sudah Terinstall**

Dependencies telah ditambahkan ke `package.json`:

```bash
npm install
# atau
npm install mysql2@^3.15.1 dotenv@^16.4.5
```

### 2. **Konfigurasi Environment**

Buat file `.env` di root folder aplikasi:

```bash
# Copy dari .env.example
cp .env.example .env
```

Edit `.env` dengan konfigurasi database Anda:

```env
# Database Configuration untuk License Service
DB_HOST=10.35.0.103          # IP/hostname database MySQL
DB_PORT=3306                 # Port MySQL (default 3306)
DB_USER=orsync_admin         # Username MySQL
DB_PASSWORD=semangka         # Password MySQL
DB_NAME=license_app          # Nama database

# Environment
NODE_ENV=development         # production untuk release
```

### 3. **Setup Database**

Jalankan SQL scripts untuk membuat tables:

```sql
-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    user_type VARCHAR(50),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    price DECIMAL(10, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Licenses table
CREATE TABLE IF NOT EXISTS licenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    license_key VARCHAR(50) UNIQUE NOT NULL,
    product_id INT NOT NULL,
    user_id INT NOT NULL,
    status ENUM('active', 'inactive', 'expired', 'revoked') DEFAULT 'inactive',
    valid_until DATETIME NOT NULL,
    max_activations INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX (license_key),
    INDEX (status)
);

-- Activations table
CREATE TABLE IF NOT EXISTS activations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    license_id INT NOT NULL,
    hardware_id VARBINARY(32) NOT NULL,
    motherboard_serial VARCHAR(255),
    mac_address VARCHAR(17),
    disk_serial VARCHAR(255),
    public_ip VARCHAR(15),
    local_ip VARCHAR(15),
    is_active BOOLEAN DEFAULT 1,
    deactivation_reason VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (license_id) REFERENCES licenses(id),
    UNIQUE KEY (license_id, hardware_id),
    INDEX (is_active)
);
```

### 4. **Test License Key Creation**

Insert test data untuk testing:

```sql
-- Insert test user
INSERT INTO users (full_name, user_type, email) VALUES
('Test User', 'trial', 'test@brin.go.id');

-- Insert test product
INSERT INTO products (name, description, price) VALUES
('OrSync', 'Orbit Synchronization System', 0.00);

-- Insert test license (valid sampai 1 tahun)
INSERT INTO licenses (license_key, product_id, user_id, status, valid_until, max_activations) VALUES
('TEST-1234-5678-9ABC', 1, 1, 'active', DATE_ADD(NOW(), INTERVAL 1 YEAR), 5);
```

**License Key Format**: `XXXX-XXXX-XXXX-XXXX` (harus uppercase)

### 5. **Run Application**

#### Development Mode

```bash
npm run dev:electron
# atau
npm run dev                # React dev server
# Dalam terminal terpisah:
npm start                  # Electron app
```

#### Production Build

```bash
npm run build
```

## ✅ Verification Checklist

### Database Connection

- [ ] MySQL service running
- [ ] Database `license_app` exists
- [ ] User `orsync_admin` dapat login
- [ ] Tables sudah dibuat

### Application

- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file configured
- [ ] No build errors (`npm run build:react`)
- [ ] App starts without errors

### License Feature

- [ ] License dialog muncul on startup (jika belum activated)
- [ ] Bisa enter license key dengan format validation
- [ ] Database query berhasil
- [ ] License activation berhasil
- [ ] License info visible di About tab

## 🐛 Troubleshooting

### Database Connection Error

**Error**: `ECONNREFUSED localhost:3306`

**Solution**:

1. Pastikan MySQL server running: `mysql -u root -p`
2. Check DB credentials di `.env`
3. Verify database & user exist:
   ```sql
   SHOW DATABASES;
   SELECT user FROM mysql.user WHERE user='orsync_admin';
   ```

### License Verification Fails

**Error**: `License verification failed`

**Solution**:

1. Check network connectivity (jika online)
2. Verify license exists di database:
   ```sql
   SELECT * FROM licenses WHERE license_key='TEST-1234-5678-9ABC';
   ```
3. Check license status (harus 'active')
4. Verify valid_until date belum expired

### Hardware Fingerprint Mismatch

**Error**: `Hardware fingerprint mismatch`

**Solution**:

1. License sudah activated di device lain
2. Hardware berubah (disk, motherboard, network)
3. Deactivate dari device lama dulu
4. Atau gunakan feature "Transfer License"

### Limited Mode Stuck

**Problem**: Aplikasi tetap di limited mode setelah license activated

**Solution**:

1. Restart aplikasi
2. Check `.env` database config
3. Manual verify: open DevTools → check console logs
4. Clear cache & reinstall

## 📱 API Usage

### React Components

```jsx
// Use LicenseManager wrapper (in renderer.jsx)
<LicenseManager onLicenseVerified={handleLicenseStatus}>
  <App />
</LicenseManager>;

// Use in components
const LicenseActivation = ({ onActivationSuccess, onSkip }) => {
  // activation logic
};

// Show restricted popup
<LicenseRestrictedPopup isVisible={!isLicensed} onClose={handleClose} featureName="Advanced Settings" />;
```

### Electron IPC API

```javascript
// In renderer process
const fingerprint = await window.electronAPI.getDeviceFingerprint();
const activated = await window.electronAPI.isLicenseActivated();
const result = await window.electronAPI.smartActivateLicense(licenseKey);
const verified = await window.electronAPI.verifyLicense();
const info = await window.electronAPI.getLicenseInfo();
```

## 🔄 License Management

### Activate License

```
1. Start app → License dialog
2. Enter license key (format: XXXX-XXXX-XXXX-XXXX)
3. System auto-validates dengan database
4. Activation succeeds → Full mode
```

### Deactivate License

```sql
UPDATE activations
SET is_active = 0, deactivation_reason = 'User deactivated'
WHERE license_id = 1;
```

### Transfer License

```
1. Deactivate dari device lama
2. Activate di device baru dengan same license key
3. System akan create new activation record
```

### Check Activations Count

```sql
SELECT COUNT(*) as active_count
FROM activations
WHERE license_id = 1 AND is_active = 1;
```

## 📊 Monitoring

### License Status Dashboard

Log di browser console:

```javascript
// Debug info
console.log("License Status:", await window.electronAPI.verifyLicense());
console.log("License Info:", await window.electronAPI.getLicenseInfo());
console.log("Device Fingerprint:", await window.electronAPI.getDeviceFingerprint());
```

### Database Queries

Check activation history:

```sql
SELECT * FROM activations WHERE license_id = 1 ORDER BY updated_at DESC;
SELECT * FROM licenses WHERE license_key = 'TEST-1234-5678-9ABC';
```

## 🚀 Production Deployment

### Before Going Live

1. **Security**
   - [ ] `.env` file di `.gitignore`
   - [ ] Database credentials encrypted
   - [ ] Use SSL/TLS untuk database connection
   - [ ] Configure NODE_ENV=production

2. **Performance**
   - [ ] Test dengan multiple concurrent activations
   - [ ] Monitor database query performance
   - [ ] Setup error logging service

3. **Monitoring**
   - [ ] Setup database backups
   - [ ] Monitor license activation logs
   - [ ] Alert on suspicious patterns

### Production Environment

```env
# .env.production
DB_HOST=db.production.server
DB_PORT=3306
DB_USER=prod_user
DB_PASSWORD=<secure_password>
DB_NAME=license_production
NODE_ENV=production
```

## 📞 Support

Jika ada issue, check:

1. Database connection di `.env`
2. MySQL tables structure
3. License key format
4. Hardware fingerprint compatibility
5. Application logs (dev console)

---

**Last Updated**: January 19, 2026  
**Version**: 1.0.0
