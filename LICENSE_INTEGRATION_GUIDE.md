# 🔐 OrSync License Integration Guide

Panduan lengkap untuk mengintegrasikan sistem lisensi CelestiaKey ke aplikasi OrSync.

## 📋 Prerequisites

-   MySQL Server (XAMPP, WAMP, atau MySQL standalone)
-   Node.js dan npm
-   OrSync application

## 🚀 Quick Setup

### 1. Database Setup

**Jalankan MySQL Server** (melalui XAMPP/WAMP atau service)

**Import Database Schema:**

```sql
-- Buka MySQL Command Line atau phpMyAdmin
-- Jalankan file: database/setup_license_db.sql
mysql -u root -p < database/setup_license_db.sql
```

**Atau manual via phpMyAdmin:**

1. Buka phpMyAdmin (http://localhost/phpmyadmin)
2. Create database `license_app`
3. Import file `database/setup_license_db.sql`

### 2. Environment Configuration

File `.env` sudah dikonfigurasi:

```env
# Database Configuration
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=semangka
DB_NAME=license_app
DB_PORT=3306

# Development Environment
NODE_ENV=development
```

### 3. Dependencies Installation

Dependencies sudah ditambahkan ke package.json:

```bash
npm install
```

### 4. Test License Keys

Gunakan license keys berikut untuk testing:

| License Key           | Status     | Expires     | Max Devices | Purpose      |
| --------------------- | ---------- | ----------- | ----------- | ------------ |
| `ORSY-2025-DEMO-0001` | ✅ Active  | 31 Dec 2025 | 2           | Demo/Testing |
| `ORSY-2025-DEMO-0002` | ✅ Active  | 30 Jun 2025 | 1           | Limited Demo |
| `ORSY-2025-TEST-0001` | ✅ Active  | Unlimited   | 3           | Development  |
| `ORSY-2025-EXPR-0001` | ❌ Expired | 31 Dec 2024 | 1           | Test Expired |

## 🎯 Features Implemented

### ✅ License Activation Dialog

-   Muncul saat pertama kali menjalankan OrSync
-   Format license key validation (XXXX-XXXX-XXXX-XXXX)
-   Real-time hardware fingerprinting
-   Database integration untuk validasi

### ✅ Hardware Binding

-   Unique device fingerprinting berdasarkan:
    -   CPU model dan cores
    -   MAC address
    -   Platform, architecture, hostname
    -   Memory total
-   SHA-256 hashing untuk security

### ✅ Offline Support

-   License tersimpan lokal setelah aktivasi
-   Periodic online verification (24 jam default)
-   Graceful fallback saat database tidak tersedia
-   Limited mode untuk akses tanpa license

### ✅ License Management

-   Status monitoring (active/expired/revoked)
-   Multiple device support (sesuai max_activations)
-   Hardware change detection
-   Deactivation support

### ✅ Error Handling

-   Comprehensive error codes dan messages
-   User-friendly error dialogs
-   Retry mechanisms
-   Limited mode fallback

## 🔧 Integration Details

### File Structure

```
src/
├── components/
│   ├── LicenseActivation.jsx     # Modal aktivasi license
│   └── LicenseManager.jsx        # Wrapper untuk license management
├── services/
│   ├── activationService.js      # Core license service
│   └── ipcHandlers.js           # IPC handlers (updated)
├── preload.js                   # Electron preload (updated)
└── App.jsx                      # Main app (updated)

database/
└── setup_license_db.sql         # Database schema + sample data
```

### API Methods Available

**Dari renderer process (React components):**

```javascript
// Check activation status
await window.electronAPI.isLicenseActivated();

// Get device fingerprint
await window.electronAPI.getDeviceFingerprint();

// Activate license
await window.electronAPI.activateLicense(licenseKey);

// Verify license
await window.electronAPI.verifyLicense();

// Get license info
await window.electronAPI.getLicenseInfo();

// Deactivate license
await window.electronAPI.deactivateLicense();
```

## 🧪 Testing

### 1. First Run Test

1. Jalankan OrSync: `npm run dev:electron`
2. License activation dialog akan muncul
3. Masukkan license key: `ORSY-2025-TEST-0001`
4. Klik "Activate License"
5. Aplikasi akan normal load setelah aktivasi

### 2. Offline Test

1. Aktivasi license dengan internet
2. Disconnect internet
3. Restart aplikasi
4. Aplikasi akan berjalan normal (offline mode)

### 3. Hardware Change Test

1. Aktivasi license
2. Restart aplikasi dengan device fingerprint berbeda (untuk testing)
3. System akan detect hardware change dan minta reactivation

### 4. Expired License Test

1. Gunakan license: `ORSY-2025-EXPR-0001`
2. System akan show "License Expired" error
3. Option untuk reactivate atau limited mode

## 🛡️ Security Features

### Implemented

-   ✅ Hardware fingerprinting dengan SHA-256
-   ✅ Local data encryption (AES-256)
-   ✅ Database transaction safety
-   ✅ License key format validation
-   ✅ Device binding enforcement

### Recommended for Production

-   [ ] SSL/TLS untuk database connection
-   [ ] API key untuk external license server
-   [ ] Rate limiting untuk activation attempts
-   [ ] Audit logging
-   [ ] License key generation service
-   [ ] Payment integration

## 🎛️ Configuration Options

**ActivationService Constructor Options:**

```javascript
const activationService = new ActivationService({
    database: {
        host: "localhost",
        port: 3306,
        user: "root",
        password: "password",
        database: "license_app",
    },
    appName: "OrSync",
    appVersion: "25.0.0",
    checkInterval: 24 * 60 * 60 * 1000, // 24 hours
    activationPath: "~/.orsync-license",
});
```

## 🐛 Troubleshooting

### Database Connection Issues

```bash
# Check MySQL service
# Windows: services.msc -> MySQL
# XAMPP: Start MySQL dari control panel
```

### License File Corruption

```bash
# Delete local license file (akan minta reactivation)
# Location: ~/.app-license/activation.json
```

### Development Reset

```sql
-- Reset all activations (for testing)
UPDATE activations SET is_active = FALSE;
DELETE FROM activations WHERE device_fingerprint LIKE '%test%';
```

## 📞 Support

### License Issues

-   Check database connection
-   Verify license key format
-   Contact: support@orsync.com

### Technical Issues

-   Check console logs
-   Verify .env configuration
-   Review error codes in LicenseManager component

## 🔄 Next Steps

### Enhancement Ideas

1. **Web-based License Management Panel**

    - Admin interface untuk manage licenses
    - User self-service portal
    - Analytics dan reporting

2. **Advanced Features**

    - Time-based licenses (hourly/daily)
    - Feature-based licensing
    - Organization/team licenses
    - License transfer system

3. **Integration Options**
    - Stripe/PayPal payment integration
    - Email notification system
    - Mobile app licensing
    - Cloud license server

---

**✨ License system fully integrated! OrSync sekarang memiliki sistem lisensi professional yang siap untuk production.**
