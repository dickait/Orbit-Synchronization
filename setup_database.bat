@echo off
echo =====================================
echo OrSync License Database Setup
echo =====================================
echo.
echo This script will setup MySQL database for OrSync license system
echo.
echo Prerequisites:
echo - MySQL Server must be running (XAMPP, WAMP, or standalone MySQL)
echo - Database credentials: root/semangka
echo.
pause

echo.
echo Creating database and tables...
mysql -u root -psemangka < database/setup_license_db.sql

if %errorlevel% == 0 (
    echo.
    echo =====================================
    echo Database setup completed successfully!
    echo =====================================
    echo.
    echo Test license keys available:
    echo - ORSY-2025-DEMO-0001 (Valid until Dec 2025, 2 devices)
    echo - ORSY-2025-TEST-0001 (Unlimited, 3 devices, for development)
    echo - ORSY-2025-EXPR-0001 (Expired, for testing error handling)
    echo.
    echo Database: license_app
    echo Host: 127.0.0.1:3306
    echo User: root
    echo Password: semangka
    echo.
    echo You can now restart OrSync to see the license activation dialog.
    echo.
) else (
    echo.
    echo =====================================
    echo Database setup FAILED!
    echo =====================================
    echo.
    echo Please check:
    echo 1. MySQL server is running
    echo 2. Credentials are correct (root/semangka)
    echo 3. You have sufficient privileges
    echo.
    echo You can also manually import database/setup_license_db.sql
    echo via phpMyAdmin or MySQL Workbench
    echo.
)

pause