# Backend Issues - Tickets for Backend Team

**Date:** December 10, 2024  
**Reporter:** Frontend Team  
**Priority:** HIGH

---

## 1. Daily Plan Blocking New Purchases After Exhaustion ⚠️ CRITICAL

**Status:** CONFIRMED BUG - Blocks revenue

### Problem
When a user exhausts their Daily plan (0 tokens left), they CANNOT purchase any new plan (Daily, Weekly, or Monthly) until the next day, even though they have 0 plays left.

### Steps to Reproduce
1. Purchase Monthly package → exhaust all tokens → ✅ Can buy Daily (works)
2. Purchase Daily package → exhaust all tokens → ❌ **BLOCKED from buying any package**
3. Error message shown:
   ```
   You already have an active Daily plan (0 of 1 plays left, until 2026-12-11).
   You can buy a new plan once it is used up or expires.
   Your Daily plan tokens reset tomorrow. To play now, please wait until 
   your plan expires or contact support.
   ```

### Expected Behavior
When `tokensLeft === 0`, user should be able to purchase ANY new plan immediately, regardless of which plan type they just exhausted.

### Current (Broken) Behavior
- Monthly exhausted → ✅ Can buy Daily
- Daily exhausted → ❌ Cannot buy anything (blocked until next day)

### Root Cause
Backend is treating Daily plans differently:
- Daily plans have a "tokens reset tomorrow" rule
- Backend checks if plan is "active" based on expiry date, NOT based on tokensLeft
- When tokensLeft === 0, the Daily plan is still "active" until midnight, so backend blocks new purchases

### Required Fix
Backend needs to change the purchase eligibility check:

**Current logic (broken):**
```
canBuyNewPlan = !hasActivePlan || planExpired
```

**Correct logic:**
```
canBuyNewPlan = !hasActivePlan || planExpired || tokensLeft === 0
```

The rule should be: **If you have 0 tokens, you can buy a new plan, period.**

### Testing After Fix
1. Buy Daily plan (1 token)
2. Play 1 game (exhaust to 0 tokens)
3. Try to buy Daily again → Should work ✅
4. Try to buy Weekly → Should work ✅
5. Try to buy Monthly → Should work ✅

### Impact
**Business Impact:** HIGH  
- Users with money ready to spend are BLOCKED from purchasing
- Lost revenue every day
- Poor UX ("I have no tokens but can't buy more?!")

**Affected Endpoints:**
- POST `/api/v1/subscriptions/purchase` (or similar)
- GET `/api/v1/subscriptions/can-purchase` (if exists)

---

## 2. Remove Stage/Category/Difficulty Assignment from Question Upload

**Status:** CONFIRMED - Frontend/Backend misalignment

### Problem
Backend is randomly assigning questions to `Beginner`, `Intermediate`, or `Advanced` stages during bulk upload. Frontend has removed all stage/category/difficulty references from the product.

### Context
- Product decision: Stages, Categories, and Difficulty have been removed
- All questions now live in one general pool
- Frontend does not display stage, category, or difficulty anywhere
- Backend still assigns these fields in the database

### Current Backend Behavior (from 800-question upload conversation)
1. Backend randomly picks `Beginner`, `Intermediate`, or `Advanced` for each question
2. Category is hardcoded to `"General"`
3. No DIFFICULTY column in Excel template

### Required Fix
1. **Stop assigning stage field** when uploading questions from Excel
   - Either: Set stage to `null` or empty string
   - Or: Remove stage field entirely from database schema
2. **Stop assigning category field** (or keep as `"General"` if needed for legacy data)
3. **Do NOT add DIFFICULTY column** to Excel template (not needed)

### Database Schema Decision Needed
**Option A:** Keep stage/category/difficulty fields in database, set them to null/empty  
**Option B:** Remove these fields entirely from questions table

Recommend **Option A** (less risky, preserves legacy data, allows future flexibility).

### Affected Code
- Bulk upload endpoint: POST `/api/v1/admin/trivia/questions/bulk-upload`
- Question creation logic (the part that randomly assigns stages)

### Testing After Fix
1. Upload the 800-question Excel (Nolly-Win-Questions-800.xlsx)
2. Verify no questions are assigned to Beginner/Intermediate/Advanced
3. Verify questions appear in trivia games correctly
4. Verify frontend can fetch and display questions without errors

---

## 3. Fix 6 Rows with Errors in 800-Question Excel Upload

**Status:** CONFIRMED - Data validation errors

### Problem
6 rows in the uploaded Excel file have validation errors preventing upload:
- Duplicate answer options (e.g., option A and option B are identical)
- Empty answer options
- Row 268 specifically mentioned as having issues

### Required Fix
Backend engineer needs to:
1. **Share the exact row numbers** with validation errors (backend has these)
2. **Share what the specific errors are** for each row
3. Frontend will fix the Excel and re-send it

### Next Step
Backend to provide:
```
Row X: Duplicate options (A and C both say "...")
Row Y: Empty option D
Row 268: [specific error]
...
```

Then frontend will correct the Excel and resend for upload.

---

## 4. Admin Token Balance Endpoint Returns Stale Data

**Status:** CONFIRMED - Data staleness issue

### Problem
Admin user detail endpoint returns stale `tokenBalance`:
- Player dashboard endpoint: GET `/api/v1/dashboard` → returns `tokensLeft: 7` (correct, real-time)
- Admin user detail endpoint: GET `/api/v1/admin/users/{userId}` → returns `tokenBalance: 9` (stale, cached)

### Example
User plays 2 games:
- Player sees: 7 tokens (correct)
- Admin sees: 9 tokens (stale by 2)

### Root Cause
Different endpoints, different data sources:
- `/api/v1/dashboard` queries wallet balance in real-time
- `/api/v1/admin/users/{userId}` returns cached or denormalized data

### Required Fix
Admin user detail endpoint should return real-time token balance, not cached value.

**Options:**
1. Query wallet balance table directly in admin endpoint
2. Update cached tokenBalance whenever wallet changes
3. Add a "last updated" timestamp so admin knows data freshness

### Affected Endpoint
- GET `/api/v1/admin/users/{userId}`

### Testing After Fix
1. Record user's token balance in player dashboard
2. Play 1 game
3. Check player dashboard → should show -1 token
4. Check admin user detail page → should show same -1 token (not stale)

---

## 5. Missing `subscriptionStatus` Field in Admin User Detail Response

**Status:** CONFIRMED - Missing field

### Problem
Admin user detail endpoint does not include `subscriptionStatus` field in response:
- Frontend expects: `subscriptionStatus?: "ACTIVE" | "EXPIRED" | "CANCELLED"`
- Backend returns: field is missing

### Current Workaround
Frontend fallback: checks `recentSubscriptions[0]?.status` to get status.

### Required Fix
Add `subscriptionStatus` field to GET `/api/v1/admin/users/{userId}` response:

```typescript
{
  userId: string;
  email: string;
  tokenBalance: number;
  subscriptionStatus?: "ACTIVE" | "EXPIRED" | "CANCELLED";  // ADD THIS
  recentSubscriptions: [...];
  ...
}
```

### Affected Endpoint
- GET `/api/v1/admin/users/{userId}`

### Testing After Fix
1. Call GET `/api/v1/admin/users/{userId}`
2. Verify response includes `subscriptionStatus` field
3. Verify status matches user's actual current subscription state

---

## 6. Tokens Not Debited When Starting Game (Already Documented)

**Status:** CONFIRMED BACKEND BUG - See `BACKEND_ISSUES.md` for full details

### Summary
Tokens are not being debited when user starts a game. Confirmed via Postman testing (bypassed frontend entirely). Backend `POST /api/v1/game/attempts` endpoint is not executing wallet debit logic.

### Impact
- Users can play unlimited games
- Token purchases have no effect
- Game economy is broken

**Full details in:** `BACKEND_ISSUES.md`

---

## Summary Table

| # | Issue | Priority | Impact | Blocks Revenue? |
|---|-------|----------|--------|-----------------|
| 1 | Daily plan blocks new purchases when exhausted | 🔴 CRITICAL | Users can't buy when they want to | ✅ YES |
| 2 | Backend still assigns stages (removed from product) | 🟡 MEDIUM | Data misalignment, confusion | ❌ No |
| 3 | 6 rows with errors in 800-question Excel | 🟡 MEDIUM | 794 questions will upload, 6 won't | ❌ No |
| 4 | Admin token balance is stale | 🟡 MEDIUM | Admin sees wrong data | ❌ No |
| 5 | Missing subscriptionStatus field | 🟢 LOW | Frontend has workaround | ❌ No |
| 6 | Tokens not debited on game start | 🔴 CRITICAL | Infinite free plays | ✅ YES |

---

## Next Steps

**For Backend Engineer:**
1. Fix #1 (Daily plan purchase block) - URGENT, blocking revenue
2. Fix #6 (Token debit) - URGENT, game economy broken
3. Provide row numbers for #3 (Excel errors) - Frontend will fix and resend
4. Fix #2 (Remove stage assignment) - Quick fix, alignment with product
5. Fix #4 and #5 when time allows - Lower priority

**For Frontend:**
- Waiting on backend for Excel error details (#3)
- All other issues are backend-only, no frontend changes needed

---

**Document Owner:** Frontend Team  
**Last Updated:** December 10, 2024
