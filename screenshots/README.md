# Screenshots - "Checkout Still Open" 409 Dialog State

## Overview
This documents the visual state of the "Checkout still open" dialog that appears when a 409 "A purchase is already in progress" error occurs.

## Dialog State

### Title
**Before:** "Payment already pending"  
**After:** "Checkout still open"

### Body Text
**Before:** Server message + appended text ("A checkout you started a few minutes ago is still unpaid...")  
**After (with saved record):** "You started a checkout for the {packageName} plan at {HH:mm} that has not been paid. Finish it, or start a new one in about 10 minutes."  
**After (no saved record):** "You started a checkout that has not been paid. Finish it, or start a new one in about 10 minutes."

Example with record: "You started a checkout for the Daily plan at 15:30 that has not been paid. Finish it, or start a new one in about 10 minutes."

### Buttons

#### Check status (Primary)
- **Position:** Left
- **Style:** Gradient button (red/brand color) - PRIMARY
- **Text:** "Check status" or "Checking..." when loading
- **State:** Enabled

#### Try again (Secondary, Disabled for 10 minutes)
- **Position:** Right
- **Style:** Outline button - SECONDARY
- **Text (disabled):** "Available in about N min" where N counts down from 10 to 0
- **Text (enabled):** "Try again"
- **State:** Disabled for 10 minutes from checkout start, then enabled
- **Countdown:** Updates every 30 seconds
- **Special case:** If no saved record, uses current time minus 9 minutes (enables after 1 minute)

### Visual Characteristics

#### At 390px (Mobile)
- Dialog is centered on screen with backdrop
- Full width with padding (max-w-md)
- Buttons stack horizontally but may wrap on very narrow screens
- Text wraps naturally
- Touch targets are 44x44px minimum

#### At 1440px (Desktop)
- Dialog is centered on screen with backdrop
- Max width of md (28rem / 448px)
- Buttons side-by-side with comfortable spacing
- Same layout, just more whitespace around dialog

## Key Differences from Previous State

1. **Title:** Changed from "Payment already pending" to "Checkout still open"
2. **Message:** Custom message with package name and time, server message NOT shown
3. **Button order:** "Check status" is now PRIMARY (gradient), "Try again" is SECONDARY (outline)
4. **Button state:** "Try again" is disabled with countdown label for 10 minutes
5. **Countdown:** Label updates from "Available in about 10 min" down to "Available in about 1 min", then becomes "Try again" when enabled

## Implementation Details

### Time Formatting
- Time is formatted in Africa/Lagos timezone
- Format: HH:mm (24-hour, e.g., "15:30")
- Uses `toLocaleTimeString("en-US", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit", hour12: false })`

### Countdown Logic
- Calculated as: `10 minutes - (current time - start time)`
- Rounded up: `Math.ceil(remaining / 60000)`
- Updates every 30 seconds via setInterval
- Cleaned up on unmount

### Fallback Behavior
- If no saved record exists: uses current time minus 9 minutes
- Result: "Try again" button enables after 1 minute instead of 10 minutes
- Fallback message: no package name or time, generic wording

## Testing Coverage

All four test scenarios pass:
1. ✓ Title and body text appear with custom message (server message does not appear)
2. ✓ "Try again" button disabled with countdown, enabled after 10 minutes
3. ✓ Fallback text and 60-second delay when no saved record
4. ✓ Different 409 message does NOT trigger this state

## Mock HTML
A visual mockup is available at `screenshots/dialog-mockup.html` showing the dialog appearance.
Open this file in a browser to see the exact visual state.
