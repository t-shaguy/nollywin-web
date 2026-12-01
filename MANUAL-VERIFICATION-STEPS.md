# Manual Verification Steps - Date Picker Icon Fix

## Prerequisites
```bash
npm run dev
# Navigate to http://localhost:3000/admin/login
# Login with admin credentials
```

## Test 1: Create Draw Modal (Mobile - 390px)

### Setup
1. Open Chrome DevTools (F12)
2. Click device toolbar icon or press `Ctrl+Shift+M`
3. Set dimensions to **390 × 844** (iPhone 12 Pro)
4. Navigate to **Admin > Rewards**

### Steps
1. Click **"Create Draw"** button
2. **Verify**: Three date input fields visible:
   - Start Date
   - End Date  
   - Draw Date
3. **Check calendar icons**:
   - Icons should be **white/light colored** (not invisible black)
   - Icons should be clearly visible against dark input background
   - Hover over icon → should brighten slightly
4. **Click Start Date calendar icon**
5. **Verify date picker popup**:
   - Popup should use dark theme (light text on dark background)
   - Calendar numbers should be readable
   - Selected date should have brand color highlight
6. **Test touch area**:
   - Tap calendar icon → picker should open
   - Tap area should feel comfortable (44×44px minimum)

### Screenshots to Capture
- `mobile-390px-create-draw-modal-icons.png` - Modal showing all three date fields with visible icons
- `mobile-390px-date-picker-open.png` - Date picker popup in dark theme

## Test 2: Create Draw Modal (Desktop - 1440px)

### Setup
1. Keep DevTools open
2. Set dimensions to **1440 × 900**
3. Stay on **Admin > Rewards** with modal open (or reopen)

### Steps
1. Same verification as mobile test
2. Icons should be slightly smaller (desktop padding)
3. Hover effect should work smoothly

### Screenshots to Capture
- `desktop-1440px-create-draw-modal-icons.png`
- `desktop-1440px-date-picker-open.png`

## Test 3: Month Selector Quick-Fill

### Steps (while in Create Draw modal)
1. Find the **"Quick-fill: Monthly draw"** section
2. Click the **month input** (type="month")
3. **Verify**:
   - Month picker icon is visible (white/light)
   - Month picker popup opens in dark theme
4. Select a month (e.g., August 2026)
5. **Verify**: All three date fields auto-populate correctly

## Test 4: Reports Filters (Mobile - 390px)

### Setup
1. Set dimensions to **390 × 844**
2. Navigate to **Admin > Reports**

### Steps
1. Scroll to **"Money Received"** section
2. Find the date filter inputs (FROM and TO dates)
3. **Verify**:
   - Both calendar icons visible (white/light)
   - Icons respond to tap (open date picker)
   - Date pickers use dark theme

### Screenshots to Capture
- `mobile-390px-reports-filters.png` - Filter bar with visible date icons

## Test 5: Reports Filters (Desktop - 1440px)

### Setup
1. Set dimensions to **1440 × 900**
2. Stay on **Admin > Reports**

### Steps
1. Same verification as mobile test
2. Test all report types:
   - Draws Report (2 date inputs)
   - Money Received (2 date inputs)
   - Subscription Entries (2 datetime-local inputs)

### Screenshots to Capture
- `desktop-1440px-reports-filters.png`

## Test 6: Winners Filters

### Setup
Navigate to **Admin > Winners**

### Steps
1. Check **"Winners"** tab filters:
   - FROM date input → icon visible
   - TO date input → icon visible
2. Check **"Redemptions"** tab filters:
   - FROM date input → icon visible
   - TO date input → icon visible

## Test 7: Winner Action Modals

### Setup (requires a winner record)
1. Navigate to **Admin > Winners**
2. Click action menu on any winner row

### Steps
1. Click **"Mark Prize Fulfilled"**
2. **Verify**: "Fulfilled On" date input has visible calendar icon
3. Close modal
4. Click **"Mark Prize Shipped"**
5. **Verify**: "Fulfilled On" date input has visible calendar icon

## Test 8: Notifications Filters

### Setup
Navigate to **Admin > Notifications**

### Steps
1. Click **"Sent"** tab
2. Find filter section
3. **Verify**:
   - Start Date input → icon visible
   - End Date input → icon visible

## Test 9: Datetime-Local Inputs (Reports - Subscription Entries)

### Setup
Navigate to **Admin > Reports**

### Steps
1. Scroll to **"Subscription Entries"** section
2. Find FROM and TO filters (type="datetime-local")
3. **Verify**:
   - Calendar + clock icons both visible
   - Datetime picker shows both date and time selection
   - Dark theme applied to picker popup

## Browser Compatibility Tests

### Chrome/Edge (Primary)
- All features should work perfectly
- Date picker uses native Chrome dark theme
- Icons inverted and visible

### Safari (macOS - if available)
- Date picker uses native Safari dark theme
- Icons inverted and visible
- Touch tap area works on iPad

### Firefox
- Date picker may look different (uses OS native picker)
- Icon may be text-based instead of graphical
- Dark theme should still apply to popup

## CSS Inspection

### DevTools Check
1. Open any date input in DevTools
2. Find the `::webkit-calendar-picker-indicator` pseudo-element
3. **Verify computed styles**:
   ```css
   filter: invert(1);
   opacity: 0.85;
   cursor: pointer;
   padding: 14px; /* mobile < 768px */
   padding: 8px;  /* desktop ≥ 768px */
   margin: -14px; /* mobile */
   margin: -8px;  /* desktop */
   ```
4. **Hover state**:
   ```css
   opacity: 1;
   filter: invert(1) brightness(1.2);
   ```

## Success Criteria Checklist

- [ ] All 23 date/time/month inputs show visible icons
- [ ] Icons are white/light colored on dark backgrounds
- [ ] Hover/focus states provide visual feedback
- [ ] Touch tap area is 44×44px minimum on mobile (<768px)
- [ ] Date picker popups use dark theme (readable)
- [ ] Month picker works and shows visible icon
- [ ] Datetime-local pickers show both date and time
- [ ] No layout shift when icons render
- [ ] Icons work in Chrome, Edge, Safari
- [ ] Firefox uses appropriate alternative UI

## Common Issues to Check For

❌ **If icons are still black/invisible**:
- Check `color-scheme: dark` is applied to `:root`, `.dark`, `.theme-admin`
- Verify `filter: invert(1)` is in globals.css
- Clear browser cache and hard refresh

❌ **If date picker popup is unreadable**:
- Verify `color-scheme: dark` is set (tells browser to use dark popup)
- Try different browser (Chrome/Edge have best support)

❌ **If tap area feels too small on mobile**:
- Inspect element, verify `padding: 14px; margin: -14px;` on mobile
- Check media query `@media (min-width: 768px)` reduces to 8px only on desktop

## Screenshot Naming Convention

Save screenshots with this naming:
- `{device}-{width}px-{location}-{state}.png`

Examples:
- `mobile-390px-create-draw-modal-icons.png`
- `mobile-390px-date-picker-open.png`
- `desktop-1440px-reports-filters.png`
- `mobile-390px-month-picker-open.png`

## Final Deliverables

After completing manual verification:

1. **Screenshots folder** containing:
   - 3 mobile (390px) screenshots
   - 3 desktop (1440px) screenshots
   - Optional: browser comparison screenshots

2. **Verification report** noting:
   - All 23 inputs checked ✓
   - Any browser-specific differences
   - Any accessibility concerns
   - Performance observations

3. **Build output** (already captured):
   - ✅ TypeScript check passed
   - ✅ Build completed successfully
   - ✅ No CSS errors

## Automated Test (Optional)

If Playwright auth is fixed, run:
```bash
npx playwright test tests/date-picker-visual.spec.ts --headed
```

This will automate the screenshot capture process.
