# 🚀 QUICK DATABASE SETUP

## Setup MySQL Database untuk OrSync License System

### Option 1: Via phpMyAdmin (Recommended)

1. Buka **XAMPP Control Panel** dan start **MySQL**
2. Buka browser: http://localhost/phpmyadmin
3. Klik **"New"** di sidebar kiri
4. Buat database dengan nama: `license_app`
5. Klik database `license_app` yang baru dibuat
6. Klik tab **"Import"**
7. Choose file: `database/setup_license_db.sql`
8. Klik **"Import"**

### Option 2: Via MySQL Command Line

```bash
# 1. Masuk ke MySQL command line
mysql -u root -p

# 2. Buat database
CREATE DATABASE license_app;
USE license_app;

# 3. Import schema
SOURCE C:/Users/dicka/Documents/program/javascript/satpc-brin2/database/setup_license_db.sql;

# 4. Exit
EXIT;
```

### Option 3: Via PowerShell/CMD

```cmd
# Pastikan MySQL ada di PATH, atau gunakan full path
mysql -u root -psemangka < "C:\Users\dicka\Documents\program\javascript\satpc-brin2\database\setup_license_db.sql"
```

## ✅ Test Koneksi Database

Setelah database setup, restart aplikasi:

```bash
npm run dev:electron
```

## 🔑 Test License Keys

Gunakan license key berikut untuk testing:

-   `ORSY-2025-TEST-0001` - Development license (unlimited time, 3 devices)
-   `ORSY-2025-DEMO-0001` - Demo license (valid until Dec 2025, 2 devices)

## 🔧 Jika Ada Masalah

1. **Database connection failed:**
    - Cek MySQL service sudah running
    - Verify .env settings (DB_PASSWORD=semangka)
2. **License key invalid:**
    - Pastikan database sudah import sample data
    - Check spelling license key
3. **Port conflict:**
    - OrSync sekarang menggunakan port 5177
    - Tutup aplikasi lain yang menggunakan port tersebut

---

**Status: Database query sudah diperbaiki ✅**
**Status: Port conflict sudah diatasi ✅**
**Next: Setup MySQL database dan test license activation 🚀**
