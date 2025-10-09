# Azimuth Continuation Feature

## Overview

Fitur ini mengatasi masalah efisiensi rotasi antenna ketika satelit melewati batas 0°/360° azimuth. Tanpa fitur ini, antenna akan berputar 350°+ untuk mencapai azimuth kecil, yang tidak efisien.

## Problem Example

**LAPAN-A2 pass dari Barat ke Timur di stasiun Rancabungur, Bogor:**

-   Satelit muncul di AZ 300°
-   Bergerak melalui AZ 330°, 359°, 0°, 1°, 30°, 50°
-   **Tanpa continuation:** Antenna berputar dari 359° ke 1° = 358° balik arah
-   **Dengan continuation:** Antenna lanjut dari 359° ke 361° = 2° searah

## Solution Logic

### Calculation Function

```javascript
const calculateEfficientAzimuth = (currentAz, lastAz) => {
    if (lastAz === null) return currentAz; // First command

    const diff = currentAz - (lastAz % 360);

    if (diff < -180) {
        // East crossing: 359° → 1° becomes 359° → 361°
        return lastAz + (360 + diff);
    } else if (diff > 180) {
        // West crossing: 1° → 359° becomes 1° → -1°
        return lastAz - (360 - diff);
    } else {
        // Normal movement
        return currentAz;
    }
};
```

### Example Scenarios

#### Scenario 1: East Crossing (Normal Case)

```
Satellite Track: AZ 350° → 355° → 359° → 3° → 10° → 20°
Commands Sent:   AZ 350  → 355  → 359  → 363 → 370 → 380
Antenna Motion:  Continuous clockwise rotation (efficient)
```

#### Scenario 2: West Crossing (Reverse Case)

```
Satellite Track: AZ 20° → 10° → 3° → 359° → 350° → 340°
Commands Sent:   AZ 20  → 10  → 3  → -1  → -10 → -20
Antenna Motion:  Continuous counter-clockwise rotation (efficient)
```

#### Scenario 3: Normal Movement (No Crossing)

```
Satellite Track: AZ 100° → 120° → 140° → 160° → 180°
Commands Sent:   AZ 100  → 120  → 140  → 160  → 180
Antenna Motion:  Normal tracking (no change)
```

## Implementation Details

### Auto Tracking Mode

-   Applies continuation logic automatically
-   Uses real-time satellite position data
-   Logs decisions for debugging

### Manual Mode

-   Applies continuation if large jump detected (>180°)
-   User can override with "Reset AZ" button
-   Preserves user control while adding efficiency

### Reset Conditions

Azimuth tracking resets to `null` when:

1. Satellite goes out of range
2. Switching to manual mode
3. Changing satellite/observer
4. Parking antenna (AZ0EL0)
5. Manual reset via "Reset AZ" button

## Usage Instructions

### For Operators

1. **Normal Operation:** No action needed - continuation works automatically
2. **Manual Override:** Use "Reset AZ" button if antenna position is unknown
3. **Troubleshooting:** Check console logs for azimuth calculation details

### For Developers

1. Monitor console logs with prefix `[AZ-CALC]`
2. Track `lastSentAzimuthRef.current` value
3. Test with satellites crossing 0°/360° boundary

## Console Log Examples

```
🎯 [AZ-CALC] First azimuth: 300°
🎯 [AZ-CALC] Current: 350°, Last: 300° (norm: 300°), Diff: 50°
➡️ [AZ-CALC] Normal movement: 350°
🎯 [AZ-CALC] Current: 10°, Last: 359° (norm: 359°), Diff: -349°
🔄 [AZ-CALC] East crossing detected! Using continuation: 370°
🚀 [AUTO] Sending Command: AZ370EL45 (Raw: AZ10, Efficient: AZ370)
```

## Testing Scenarios

### Test Case 1: LAPAN-A2 Rancabungur Pass

```
Observer: Rancabungur, Bogor (-6.35°, 106.87°)
Satellite: LAPAN-A2
Expected: East crossing from ~300° to ~50°
Verify: Commands use 360°+ values instead of <50°
```

### Test Case 2: Manual Reset

```
1. Start auto tracking with continuation active
2. Switch to manual mode
3. Click "Reset AZ" button
4. Enter AZ 10° manually
5. Verify: Command uses AZ10 (not continuation value)
```

### Test Case 3: Parking Recovery

```
1. Auto tracking active with AZ 370°
2. Satellite goes out of range
3. Antenna parks to AZ0EL0
4. Next pass starts from AZ 300°
5. Verify: Uses AZ300 (not continuation from 370°)
```

## Benefits

1. **Efficiency:** Reduces antenna rotation by up to 350°
2. **Wear Reduction:** Less mechanical stress on rotator
3. **Speed:** Faster positioning for communication
4. **Seamless:** No user intervention required
5. **Smart:** Automatically detects crossing scenarios

## Compatibility

-   Works with existing rotor control protocols
-   Maintains backward compatibility
-   No hardware changes required
-   Supports both auto and manual modes
