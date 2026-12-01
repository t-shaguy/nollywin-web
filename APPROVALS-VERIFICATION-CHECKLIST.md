# Approvals Page - Manual Verification Checklist

## Status: In Progress

## Test Environment
- Dev server: http://localhost:3000
- Test widths: 320, 360, 390, 768, 1024, 1440 px
- Browser zoom: 200% at 1280px

---

## Section 1: Live Updates & Refresh

### Polling Behavior
- [ ] Page polls every 30s when tab is visible
- [ ] Polling pauses when approval drawer is open
- [ ] Polling resumes when drawer closes
- [ ] Page refetches on tab focus
- [ ] Page refetches after approve/reject action

### UI Elements
- [ ] "Refresh" button visible and functional
- [ ] Shows spinner while fetching
- [ ] Displays "Updated HH:MM" label after successful refresh
- [ ] "Updated" label matches Lagos time zone (WAT)
- [ ] Refresh button is 44x44px minimum touch target

### New Items Pill
- [ ] When new items arrive while user is scrolled down, pill appears
- [ ] Pill shows correct count: "N new requests available"
- [ ] Tapping pill scrolls to top and shows new items
- [ ] Pill disappears after user scrolls to top

### Sidebar Badge
- [ ] Approvals nav item shows pending count badge
- [ ] Badge updates every 30s
- [ ] Badge shows correct number of PENDING requests
- [ ] Badge styled with amber background

### Tab Title
- [ ] Browser tab title shows "(N) Approvals | NollyWin" when N > 0
- [ ] Browser tab title shows "Approvals | NollyWin" when N = 0
- [ ] Title updates as pending count changes

---

## Section 2: Session Persistence

### Storage Mechanism
- [ ] Auth state persists in sessionStorage (not localStorage)
- [ ] Check DevTools → Application → Session Storage for admin-auth-store
- [ ] Session survives page reload
- [ ] Session clears on tab close (open new tab, should not be logged in)

### Authentication Flow
- [ ] Logout button clears sessionStorage
- [ ] After logout, user redirected to /admin/login
- [ ] 401 response redirects to /admin/login with returnTo parameter
- [ ] After login with returnTo, user lands back on original page
- [ ] returnTo URL is correctly encoded

### Test Scenario
1. [ ] Log in to /admin/change-requests
2. [ ] Reload page → still logged in
3. [ ] Log out → redirected to login, sessionStorage cleared
4. [ ] Log in again → returned to /admin/change-requests
5. [ ] Close tab, open new tab → not logged in

---

## Section 3: Icon Cards Design

### Type Icons
- [ ] DRAW requests show Ticket icon (not colored dot)
- [ ] WINNER requests show Trophy icon (not colored dot)
- [ ] Icons sit in rounded square with tinted background
- [ ] Icon colors match resource type (amber for Draw, purple for Winner)
- [ ] Icons are visible and not clipped at 320px width

### Status Pills
- [ ] PENDING shows clock icon + "Pending" in amber
- [ ] APPROVED shows check icon + "Approved" in green
- [ ] REJECTED shows X icon + "Rejected" in red
- [ ] Icons appear before text, properly aligned
- [ ] Pills are readable on all backgrounds

### Financial/Standard Tags
- [ ] Financial requests show purple "Financial" tag
- [ ] Non-financial requests show gray "Standard" tag
- [ ] Tags are aligned correctly with status pills
- [ ] Tags wrap gracefully on narrow widths

### File Indicator
- [ ] Requests with attachments show paperclip icon + "File" label
- [ ] File indicator is visible and styled consistently
- [ ] Tappable area is 44x44px minimum

### Metadata Line
- [ ] Shows "Proposed by {email} · {formatted date}"
- [ ] Email is complete and not truncated
- [ ] Date formatted as "20 Nov 2026" (not ISO format)
- [ ] Date is in Lagos time zone (WAT)
- [ ] Middle dot separator is visible
- [ ] Text does not run together (proper spacing)

### Card Layout
- [ ] No horizontal scrolling at 320px
- [ ] All content visible without clipping
- [ ] Cards stack vertically on mobile
- [ ] Touch targets are 44x44px minimum
- [ ] Spacing between cards is consistent

---

## Section 4: Dynamic Type Filters

### Filter Chips
- [ ] Type filters are NOT hard-coded
- [ ] Chips rendered dynamically from real data
- [ ] Each distinct resourceType has a chip
- [ ] Chip labels use mapper (e.g., "Draw" not "RaffleDraw")
- [ ] "All Types" chip is first in the list
- [ ] Active chip is highlighted (amber background)
- [ ] Inactive chips have gray background with hover state

### Functionality
- [ ] Clicking a type chip filters to that type only
- [ ] Clicking "All Types" shows all requests
- [ ] Type filter works independently from status filter
- [ ] Filtered count updates correctly
- [ ] Empty state shows when no requests match filter

### Console Output (Dev Mode)
- [ ] Check console for "Distinct resource types found:" log
- [ ] Note the actual resourceType values from API
- [ ] Values: ___________________________

### Touch Targets
- [ ] All filter chips are 44x44px minimum
- [ ] 8px spacing between chips
- [ ] Chips wrap on narrow widths (no horizontal scroll)

---

## Section 5: Clean Success Messages

### Message Formatting
- [ ] No "RaffleDraw" text in success messages (should be "Draw")
- [ ] No "raffle" text in success messages
- [ ] No "id=<uuid>" in messages
- [ ] "1 winner(s)" formatted as "1 winner"
- [ ] "2 winner(s)" formatted as "2 winners"
- [ ] ISO dates formatted as "3 Dec 2026"
- [ ] Example transformation verified:
  - Before: "Created RaffleDraw NW-202612-0013 id=1c0d920f-... (Games Test1, 1 winner(s), draw date 2026-12-03)"
  - After: "Created Draw NW-202612-0013: Games Test1, 1 winner, draw date 3 Dec 2026."

### Success Banner Style
- [ ] Green tinted background (success variant)
- [ ] Check-circle icon on the left
- [ ] Dismissible with X button on the right
- [ ] Auto-dismisses after 8 seconds
- [ ] Has role="status" for accessibility
- [ ] Banner is readable at all widths
- [ ] Does not cover other content

### Error Messages
- [ ] Also cleaned (no "raffle" text)
- [ ] Red/destructive styling
- [ ] AlertCircle icon
- [ ] Dismissible
- [ ] Clear and actionable

---

## Responsive Design Compliance

### All Breakpoints
- [ ] 320px - minimum phone width
- [ ] 360px - common Android phone
- [ ] 390px - iPhone 12/13/14 Pro
- [ ] 768px - tablet portrait
- [ ] 1024px - small laptop
- [ ] 1440px - desktop

### Layout Rules
- [ ] No horizontal scrolling of page at any width
- [ ] All touch targets 44x44px minimum on mobile
- [ ] Text is readable (minimum 14px on mobile)
- [ ] Spacing between touch targets at least 8px
- [ ] Long text wraps, doesn't overflow
- [ ] Modals/drawers work at all widths

### Admin Sidebar
- [ ] Visible inline at ≥1024px
- [ ] Becomes drawer with menu button at <1024px
- [ ] Drawer has focus trap and overlay
- [ ] Esc and overlay click close the drawer
- [ ] Page doesn't scroll when drawer is open

---

## Unit Tests

### formatApprovalMessage Tests
- [ ] Run: `npm test format-approval-message.test.ts`
- [ ] All 11 tests passing
- [ ] Coverage includes:
  - RaffleDraw → Draw replacement
  - RaffleWinner → Draw Winner replacement
  - UUID removal
  - winner(s) humanization
  - Date formatting
  - Combined transformations

---

## Playwright No-Raffle Test

### Test Execution
- [ ] Run: `npm run test:e2e -- tests/no-raffle-text.spec.ts`
- [ ] Test passes on approvals page
- [ ] No "raffle" text found in visible content
- [ ] Check both PENDING and APPROVED states

---

## Screenshot Deliverables

### Required Screenshots
1. [ ] Card list at 390px (mobile) - PENDING state
2. [ ] Card list at 1440px (desktop) - PENDING state
3. [ ] Card list at 320px (minimum width) - densest view
4. [ ] Refresh button with "Updated HH:MM" label
5. [ ] "N new requests available" pill (if achievable)
6. [ ] Pending count badge on sidebar nav
7. [ ] Type filter chips (showing dynamic generation)
8. [ ] Success banner with cleaned message text
9. [ ] APPROVED state cards at 390px
10. [ ] REJECTED state cards at 390px
11. [ ] Approval drawer open at 768px
12. [ ] 200% zoom at 1280px width

### "Before" Screenshots (if available from previous state)
- [ ] Old colored dot design
- [ ] Hard-coded filter chips
- [ ] Uncleaned success message with "RaffleDraw"

---

## Build & Type Check

- [x] Build passes: ✓ Compiled in 14.0s
- [x] TypeScript passes: ✓ Finished in 13.3s
- [x] No console errors during build
- [x] 35 routes generated

---

## Notes

### Distinct Resource Types Found
(Fill in after checking console in dev mode)
- 
- 
- 

### Session Storage Key
- Expected: `admin-auth-store`
- Found: ___________________________

### Edge Cases Tested
- 
- 
- 

### Issues Found
- 
- 
- 

---

## Final Sign-Off

- [ ] All sections verified and passing
- [ ] Screenshots captured and organized
- [ ] Test output documented
- [ ] No regressions introduced
- [ ] Ready for production deployment

**Verified by:** ___________________________  
**Date:** ___________________________  
**Time:** ___________________________
