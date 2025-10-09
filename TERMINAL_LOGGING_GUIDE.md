# Terminal Logging Guide - OrSync Azimuth Continuation

## Console Log Categories

### 🚀 [ORSYNC-STARTUP] - Application Initialization

Logs aplikasi startup dan feature enablement

```
🚀 [ORSYNC-STARTUP] Initializing OrSync Application
   Version: OrSync v25.0.0
   Features: Azimuth Continuation ENABLED
   Startup Time: 2024-10-09T10:30:45.123Z
```

### 📊 [STATUS] - Periodic Status Summary (Every Minute)

Status lengkap tracking setiap menit

```
📊 [STATUS] OrSync tracking summary
   Time: 2024-10-09 10:31:45 UTC
   Satellite: LAPAN-A2
   Observer: Rancabungur, Bogor
   Mode: AUTO
   Connection: ✅ Connected
   Current Position: AZ 350° EL 25°
   In Range: ✅ YES
   AZ Tracking: 350°
   Next Pass: 2h 15m 30s to AOS
```

### 🎯 [AZ-CALC] - Azimuth Calculation Process

Detail perhitungan azimuth continuation

```
🎯 [AZ-CALC] Current: 10°, Last: 359° (norm: 359°), Diff: -349°
```

### 🌅 [BOUNDARY-CROSSING] - Crossing Detection (CRITICAL)

Ketika satelit melewati 0°/360° boundary

```
🌅 [BOUNDARY-CROSSING] EAST CROSSING DETECTED!
   Pattern: 359° → 10° (satellite moving West to East)
   Without continuation: antenna would rotate 349° backwards
   With continuation: antenna continues 11° forward
   Efficient command: AZ370° (saves ~349° rotation)
```

### 🚀 [AUTO-COMMAND] - Automatic Commands

Command tracking otomatis dengan detail lengkap

```
────────────────────────────────────────────────────────────────
🚀 [AUTO-COMMAND] Satellite: LAPAN-A2
   Observer: Rancabungur, Bogor
   Raw Position: AZ 10° EL 45°
   Command Sent: AZ370EL45
   🔄 CONTINUATION APPLIED: 10° → 370°
   ✅ Rotation saved: 349°
   Time: 10:31:45 UTC
   Status: ✅ Command sent successfully
────────────────────────────────────────────────────────────────
```

### 🎮 [MANUAL-COMMAND] - Manual Commands

Command manual dari user input

```
============================================================
🎮 [MANUAL-COMMAND] User Input
   Input Values: AZ 10° EL 30°
   Command Sent: AZ370EL30
   🔄 CONTINUATION APPLIED: 10° → 370°
   ✅ Efficient routing activated
   Time: 10:31:45 UTC
   Status: ✅ Manual command sent successfully
============================================================
```

### 🤖 [MODE-CHANGE] - Tracking Mode Changes

Perubahan mode tracking

```
────────────────────────────────────────────────────────────────────────────────
🤖 [MODE-CHANGE] Switching to AUTOMATIC tracking
   Satellite: LAPAN-A2
   Observer: Rancabungur, Bogor
   Manual controls reset to 0°
────────────────────────────────────────────────────────────────────────────────
```

### 🎯 [PRE-POSITIONING] - Pass Preparation

Persiapan antenna sebelum pass (5 menit sebelum AOS)

```
🎯 [PRE-POSITIONING] Antenna prepared for next pass
   Satellite: LAPAN-A2
   Raw AOS Position: AZ 300° EL 5°
   Command Sent: AZ300EL5
   Time to AOS: 4m 35s
```

### 🔄 [TRACKING-RESET] - Reset Events

Ketika tracking di-reset karena berbagai kondisi

```
🔄 [TRACKING-RESET] Context changed
   Satellite: LAPAN-A2
   Observer: Rancabungur, Bogor
   Previous AZ tracking: 370° → RESET
   Reason: Satellite/Observer/Pass changed
```

### 🔄 [AZIMUTH-RESET] - Manual Reset

Reset manual oleh user via tombol "Reset AZ"

```
================================================================================
🔄 [AZIMUTH-RESET] Manual azimuth tracking reset
   Previous tracking value: 370°
   Continuation logic: DISABLED
   Next command will use direct azimuth values
================================================================================
```

### 🅿️ [PARKING] - Antenna Parking

Ketika antenna dipark ke posisi 0°/0°

```
🅿️ [PARKING] Antenna parked at AZ: 0 EL: 0
   AZ tracking updated: 370° → 0° (parked position)
```

### 📡 [SERIAL-DATA] - Serial Communication

Data yang diterima dari antenna controller

```
📡 [SERIAL-DATA] Received from antenna controller
   Raw data: {"azimuth":45,"elevation":30}
   Current Azimuth: 45°
   Current Elevation: 30°
```

## Monitoring Tips

### For Real-time Tracking:

```bash
# Filter untuk boundary crossing detection
grep "BOUNDARY-CROSSING" console.log

# Filter untuk continuation events
grep "CONTINUATION APPLIED" console.log

# Filter untuk commands only
grep -E "(AUTO-COMMAND|MANUAL-COMMAND)" console.log
```

### For Troubleshooting:

```bash
# Filter reset events
grep "TRACKING-RESET\|AZIMUTH-RESET" console.log

# Filter errors
grep "❌\|Error\|Failed" console.log

# Filter status summaries
grep "STATUS" console.log
```

### Key Patterns to Watch:

1. **East Crossing (Normal for LAPAN-A2 Rancabungur):**

    - Look for: `🌅 [BOUNDARY-CROSSING] EAST CROSSING DETECTED!`
    - Expected: AZ values >360° in commands
    - Benefit: Major rotation savings (300°+)

2. **Successful Continuation:**

    - Look for: `🔄 CONTINUATION APPLIED: X° → Y°`
    - Look for: `✅ Rotation saved: Z°`

3. **Reset Conditions:**

    - Look for: `🔄 [TRACKING-RESET]` entries
    - Common reasons: Sat change, out of range, mode switch

4. **Manual Override:**
    - Look for: `🔄 [AZIMUTH-RESET] Manual azimuth tracking reset`
    - Indicates user forced reset via button

## Example LAPAN-A2 Pass Sequence:

```
🎯 [PRE-POSITIONING] Antenna prepared for next pass
   Raw AOS Position: AZ 300° EL 5°
   Command Sent: AZ300EL5

🚀 [AUTO-COMMAND] Raw Position: AZ 350° EL 15°
   Command Sent: AZ350EL15
   ➡️ Direct azimuth used (no continuation needed)

🌅 [BOUNDARY-CROSSING] EAST CROSSING DETECTED!
   Pattern: 359° → 10° (satellite moving West to East)
   Efficient command: AZ370° (saves ~349° rotation)

🚀 [AUTO-COMMAND] Raw Position: AZ 10° EL 45°
   Command Sent: AZ370EL45
   🔄 CONTINUATION APPLIED: 10° → 370°
   ✅ Rotation saved: 349°

🚀 [AUTO-COMMAND] Raw Position: AZ 50° EL 25°
   Command Sent: AZ410EL25
   🔄 CONTINUATION APPLIED: 50° → 410°
```

This logging system provides complete visibility into the azimuth continuation feature operation.
