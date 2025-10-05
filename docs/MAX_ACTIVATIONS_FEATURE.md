# 🚫 Maximum Activations Limit Feature

Dokumentasi implementasi fitur pembatasan maksimum aktivasi lisensi di OrSync.

## 📋 Overview

Fitur ini mencegah aktivasi lisensi jika jumlah aktivasi aktif sudah mencapai batas maksimum (`max_activations`) yang ditetapkan dalam database.

## 🔧 Implementation Details

### 1. Database Schema

```sql
-- Field max_activations di tabel licenses menentukan batas maksimum
CREATE TABLE licenses (
    ...
    max_activations INT NOT NULL DEFAULT 1,
    ...
);

-- Tabel activations melacak device yang sudah diaktivasi
CREATE TABLE activations (
    ...
    license_id CHAR(36) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,  -- Status aktivasi
    ...
);
```

### 2. Validation Logic

#### In `checkLicenseStatus()`:

- Untuk status `inactive`: Cek apakah sudah mencapai max_activations
- Untuk status `active`: Cek apakah sudah mencapai max_activations untuk device baru

```javascript
// Count active activations
const [activeCount] = await connection.execute(
    "SELECT COUNT(*) as count FROM activations WHERE license_id = ? AND is_active = 1",
    [license.id]
);

// Check limit
if (activeCount[0].count >= license.max_activations) {
    return {
        valid: false,
        status: "max_activations_reached",
        error: `Maximum activations reached (${activeCount[0].count}/${license.max_activations})`,
        code: "MAX_ACTIVATIONS_REACHED",
        canActivate: false,
        ...
    };
}
```

#### In `smartActivateLicense()`:

- Validasi dilakukan sebelum aktivasi
- Memberikan pesan error yang informatif
- Tidak melakukan perubahan database jika limit tercapai

### 3. UI Error Messages

Error messages yang ditampilkan kepada user:

```javascript
case "MAX_ACTIVATIONS_REACHED": {
    const { current_activations, max_activations } = statusCheck.data || {};
    setError(
        `Maximum activations reached (${current_activations}/${max_activations}). ` +
        "Please deactivate the license on another device first, or contact support for additional activations."
    );
    break;
}
```

## 🧪 Testing

### Test Data Setup

Gunakan script `database/test_max_activations.sql` untuk membuat data test:

```sql
-- License dengan max_activations = 2
INSERT INTO licenses (..., max_activations, ...) VALUES
(..., 2, ...);

-- 2 activations aktif (mencapai limit)
INSERT INTO activations (..., is_active) VALUES (..., 1);
INSERT INTO activations (..., is_active) VALUES (..., 1);
```

### Test Scenarios

1. **License Key**: `TEST-1234-ABCD-EFGH`
2. **Max Activations**: 2
3. **Current Active**: 2
4. **Expected Result**: Error "Maximum activations reached (2/2)"

### Manual Testing Steps

1. Import test data: `mysql -u root -p < database/test_max_activations.sql`
2. Buka aplikasi OrSync
3. Coba aktivasi dengan license key: `TEST-1234-ABCD-EFGH`
4. Verifikasi error message muncul
5. Untuk test aktivasi berhasil, deaktivasi salah satu device dulu:
   ```sql
   UPDATE activations SET is_active = 0 WHERE id = 'test-activation-001';
   ```

## 📊 Flow Diagram

```
User Input License Key
          ↓
checkLicenseStatus()
          ↓
Count Active Activations
          ↓
activeCount >= max_activations?
          ↓                    ↓
        Yes                   No
          ↓                    ↓
Return MAX_ACTIVATIONS    Allow Activation
REACHED Error             Process
          ↓                    ↓
Show Error Message        Success
```

## 🔄 Status Changes

- **inactive → active**: Jika aktivasi berhasil dan license sebelumnya inactive
- **active → active**: Tetap active jika sudah active sebelumnya
- **Status tidak berubah**: Jika max activations tercapai

## 🎯 Error Codes

| Code                      | Description                           | Action                   |
| ------------------------- | ------------------------------------- | ------------------------ |
| `MAX_ACTIVATIONS_REACHED` | Batas maksimum tercapai               | Prevent activation       |
| `LICENSE_INACTIVE`        | License inactive tapi bisa diaktivasi | Allow activation         |
| `LICENSE_ACTIVE`          | License active dan bisa diaktivasi    | Allow activation         |
| `ALREADY_ACTIVATED`       | Sudah aktif di device ini             | Load existing activation |

## 🛠️ Troubleshooting

### Q: License tidak bisa diaktivasi meskipun ada slot kosong

**A**: Periksa database activations, mungkin ada record dengan `is_active = 1` yang tidak terlihat.

```sql
SELECT COUNT(*) FROM activations
WHERE license_id = 'your-license-id' AND is_active = 1;
```

### Q: Ingin reset semua activations untuk testing

**A**: Set semua activations ke inactive:

```sql
UPDATE activations SET is_active = 0
WHERE license_id = (SELECT id FROM licenses WHERE license_key = 'YOUR-LICENSE-KEY');
```

### Q: Ingin mengubah max_activations limit

**A**: Update license record:

```sql
UPDATE licenses SET max_activations = 5
WHERE license_key = 'YOUR-LICENSE-KEY';
```

## 📈 Benefits

1. **License Protection**: Mencegah penyalahgunaan lisensi berlebihan
2. **Revenue Protection**: Memastikan compliance dengan license terms
3. **User Experience**: Pesan error yang jelas dan actionable
4. **Administrative Control**: Admin dapat mengatur limit per license
5. **Flexible Management**: Support multiple activations per license

## 🔮 Future Enhancements

1. **Auto-deactivation**: Deaktivasi otomatis device lama jika tidak digunakan
2. **Grace Period**: Allow temporary over-activation dengan warning
3. **Device Management UI**: Interface untuk melihat dan mengelola aktivasi
4. **Usage Analytics**: Tracking penggunaan per device
5. **Dynamic Limits**: Limit yang berubah berdasarkan subscription tier
