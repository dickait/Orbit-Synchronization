# Fitur Aktivasi Lisensi - Dokumentasi Integrasi

## 📋 Ringkasan

Fitur aktivasi lisensi telah berhasil diekstrak dari branch `license_feature` dan diintegrasikan ke branch `draghorizontallyonly` (current branch). Fitur ini menambahkan sistem manajemen lisensi berbasis database MySQL untuk aplikasi OrSync.

## 🎯 Komponen yang Diintegrasikan

### 1. **Komponen React** (`src/components/`)

#### `LicenseActivation.jsx`

- Dialog untuk aktivasi lisensi baru
- Input format lisensi otomatis (XXXX-XXXX-XXXX-XXXX)
- Menampilkan device fingerprint untuk verifikasi
- Error handling dengan pesan user-friendly
- Dukungan offline dan koneksi internet

#### `LicenseManager.jsx`

- Wrapper component untuk mengontrol akses aplikasi
- Verifikasi lisensi pada startup
- Periodic background license checks (30 detik)
- Support untuk mode limited (tanpa lisensi)
- Automatic reactivation ketika lisensi kembali valid

#### `LicenseRestrictedPopup.jsx`

- Popup untuk menampilkan fitur yang terbatas
- Quick link ke aktivasi lisensi
- Hanya tampil di limited mode

### 2. **Services** (`src/services/`)

#### `activationService.js`

Service Node.js untuk mengelola siklus hidup lisensi:

- **Hardware Fingerprinting**: Unique identifier berdasarkan hardware sistem
- **Database Integration**: Koneksi MySQL untuk verifikasi dan aktivasi
- **License Verification**: Pemeriksaan validitas dan status lisensi
- **Activation Management**: Proses aktivasi dan deaktivasi lisensi
- **Offline Support**: Cache lokal untuk offline usage

**Fitur Utama:**

```javascript
// Check license status sebelum aktivasi
await activationService.checkLicenseStatus(licenseKey);

// Smart activate dengan validasi
await activationService.smartActivateLicense(licenseKey);

// Verify lisensi
await activationService.verifyLicense();

// Get device fingerprint
await activationService.getDeviceFingerprint();
```

### 3. **IPC Handlers** (`src/services/ipcHandlers.js`)

Electron IPC handlers untuk komunikasi antara renderer dan main process:

```javascript
// License API
ipcMain.handle("getDeviceFingerprint", ...)
ipcMain.handle("isLicenseActivated", ...)
ipcMain.handle("verifyLicense", ...)
ipcMain.handle("checkLicenseStatus", licenseKey)
ipcMain.handle("smartActivateLicense", licenseKey)
ipcMain.handle("getLicenseInfo", ...)
ipcMain.handle("deactivateLicense", ...)
```

### 4. **Utilities** (`src/utils/`)

#### `errorSanitizer.js`

- Membersihkan error messages dari informasi sensitif
- Mengubah error teknis menjadi user-friendly messages
- Kategorisasi error dengan suggestions
- Logging yang aman untuk debugging

## 🔌 Integrasi ke Aplikasi

### Perubahan File

1. **`preload.js`** - Expose license API ke renderer:

```javascript
window.electronAPI.getDeviceFingerprint();
window.electronAPI.isLicenseActivated();
window.electronAPI.verifyLicense();
window.electronAPI.checkLicenseStatus(key);
window.electronAPI.smartActivateLicense(key);
```

2. **`renderer.jsx`** - Wrap App dengan LicenseManager:

```jsx
<LicenseManager>
  <App />
</LicenseManager>
```

3. **`ipcHandlers.js`** - Tambah import dan handlers:

```javascript
import { ActivationService } from "./activationService.js";
// Initialize service
const activationService = new ActivationService();
```

4. **`package.json`** - Tambah dependencies:

```json
{
  "mysql2": "^3.15.1",
  "dotenv": "^16.4.5"
}
```

## 🗄️ Konfigurasi Database

Buat file `.env` di root folder:

```env
# Database Configuration untuk License Service
DB_HOST=10.35.0.103
DB_PORT=3306
DB_USER=orsync_admin
DB_PASSWORD=semangka
DB_NAME=license_app

# Environment
NODE_ENV=development
```

### Database Schema yang Diperlukan

```sql
-- Users table
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(255),
  user_type VARCHAR(50),
  ...
);

-- Products table
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255),
  ...
);

-- Licenses table
CREATE TABLE licenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  license_key VARCHAR(50) UNIQUE,
  product_id INT,
  user_id INT,
  status ENUM('active', 'inactive', 'expired', 'revoked'),
  valid_until DATETIME,
  max_activations INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ...
);

-- Activations table
CREATE TABLE activations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  license_id INT,
  hardware_id VARBINARY(32),
  motherboard_serial VARCHAR(255),
  mac_address VARCHAR(17),
  disk_serial VARCHAR(255),
  public_ip VARCHAR(15),
  local_ip VARCHAR(15),
  is_active BOOLEAN DEFAULT 1,
  deactivation_reason VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  ...
);
```

## 🔐 Flow Aktivasi Lisensi

### 1. **Startup Check**

```
App Start
    ↓
LicenseManager.checkLicenseStatus()
    ↓
├─ License file ada locally?
│   ├─ Ya → Verify online
│   │   ├─ Valid → FULL MODE ✓
│   │   └─ Invalid → LIMITED MODE ⚠️
│   │
│   └─ Tidak → Show Activation Dialog
```

### 2. **Activation Flow**

```
User Input License Key
    ↓
Format Validation (XXXX-XXXX-XXXX-XXXX)
    ↓
checkLicenseStatus(key)
    ├─ Valid & Can Activate
    ├─ Already Activated
    ├─ Max Activations Reached
    ├─ Expired
    └─ Revoked
    ↓
smartActivateLicense(key)
    ├─ Generate Hardware Fingerprint
    ├─ Create Activation Record
    ├─ Save Locally
    └─ FULL MODE ✓
```

### 3. **Periodic Verification**

```
Every 30 seconds (background)
    ↓
verifyLicense()
    ├─ Still Valid?
    │   └─ Yes → Continue
    │
    └─ Invalid?
        └─ Limited Mode ⚠️
        └─ Monitor for Reactivation
```

## 📱 UI/UX Components

### License Activation Dialog

- Professional modal dengan branding OrSync
- Device ID display untuk troubleshooting
- Real-time format validation
- Contextual error messages
- Advanced info section (collapsible)

### Limited Mode Indicators

- Popup "Feature Restricted" untuk akses limited
- Quick link ke aktivasi form
- Gentle prompts untuk upgrade

### License Info Display

- License key (masked)
- Valid until date
- Activated at timestamp
- User info
- Product info

## 🛡️ Security Features

1. **Hardware Fingerprinting**
   - Unique device identifier
   - Includes CPU, motherboard, disk, network info
   - Prevents license sharing across devices

2. **Error Sanitization**
   - Removes sensitive info dari error messages
   - Protects database credentials
   - Safe logging untuk debugging

3. **Encryption**
   - Local activation data encrypted
   - Database connections use standard encryption
   - Sensitive fields redacted in logs

4. **Database Verification**
   - Online license verification
   - Offline mode dengan local cache
   - Graceful fallback handling

## 🧪 Testing

### Test Activation Flow

1. Jalankan aplikasi tanpa license
2. Dialog aktivasi muncul
3. Masukkan license key valid
4. Aplikasi load dengan FULL MODE
5. Restart untuk memverifikasi persistence

### Test Limited Mode

1. Disconnect internet saat verifikasi
2. Aplikasi switch ke LIMITED MODE
3. Restricted features show popup
4. Reconnect internet → auto reactivate

## 📊 Status & Monitoring

License info tersedia di About tab dalam NavBar:

- License status (Active/Inactive/Expired)
- Activation date
- Valid until date
- Hardware ID
- Version info

## 🔄 Integrasi dengan Features Existing

License feature terintegrasi seamlessly dengan:

- ✅ Navigation Bar (About tab)
- ✅ IPC Handlers (satelit, antena, observer)
- ✅ Serial Port Management
- ✅ TLE Services
- ✅ Observer Management

## 📝 Notes

- **Database Connection**: Service menggunakan mysql2/promise untuk connection pooling
- **Offline Support**: Lisensi tetap berfungsi offline hingga max 24 jam (configurable)
- **Limited Mode**: Pengguna dapat menggunakan fitur terbatas tanpa lisensi
- **Graceful Degradation**: Jika database tidak tersedia, gunakan cache lokal

## 🎯 Next Steps

1. Setup database dengan credentials di `.env`
2. Test activation dengan license key
3. Configure offline interval jika diperlukan
4. Implementasi feature restrictions untuk limited mode
5. Monitor activation logs di production

---

**Version**: 1.0.0  
**Date**: January 19, 2026  
**Source**: license_feature branch extraction  
**Integrated into**: draghorizontallyonly branch
