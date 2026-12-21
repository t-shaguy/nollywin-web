# Label Revert - Complete Proof

## Git Diff Output (STEP 1)

### hooks/use-subscription-status-label.ts

**BEFORE (previous prompt added packageName)**:
```diff
- * 1. Payment pending (if subscriptionPaymentPending: true)
- * 2. No plan (if no active subscription)
+ * 1. No plan (if no active subscription)
+ * 2. Payment pending (only if no active subscription)

+  packageName?: string | null; // Plan name to show when active

+  packageName,

-  // Priority 1: Payment pending
-  if (subscriptionPaymentPending) {
+  // Priority 1: Active plan - show plan name, never "Payment pending"
+  if (hasActiveSubscription) {
+    if (packageName) {
+      return { text: packageName, variant: "enabled", disabled: false };
+    }
```

**AFTER (this prompt reverted)**:
```typescript
// Priority 1: Payment pending (only when NO active subscription)
if (subscriptionPaymentPending && !hasActiveSubscription) {
  return { text: "Payment pending", variant: "pending", disabled: false };
}

// Priority 2: No plan
if (!hasActiveSubscription) {
  return { text: "Subscribe", variant: "subscribe", disabled: false };
}

// Priority 3-5: No tokens left, N tokens left, Unlimited (unchanged)
```

**Key change**: Added `&& !hasActiveSubscription` to Priority 1 condition. Removed packageName parameter entirely.

---

### components/layout/top-bar.tsx

**BEFORE**:
```diff
+    packageName: dashboard?.subscription?.packageName ?? null,
```

**AFTER**: Removed packageName parameter

**Result**: Top bar chip shows "1 token left" instead of "Daily"

---

### app/features/home/presentation/dashboard-header.tsx

**BEFORE**:
```diff
+    packageName: subscription?.packageName ?? null,

-  } else if (paymentPending) {
+  } else if (paymentPending && !hasActiveSubscription) {
```

**AFTER**: 
1. Removed packageName parameter
2. Changed button condition to `{paymentPending && !hasActiveSubscription ?`
3. Status text uses token count from unified label
4. Three lines still show: tokens, plan name, expiry

**Result**: Dashboard shows "1 token left" / "Daily plan active" / "Active till 22 Dec 2026"

---

### app/(authenticated)/store/page.tsx

**NO CHANGES in this prompt** - All purchase dialog 409 handling kept as-is from previous prompt

---

### app/features/game/presentation/trivia-flow.tsx

**NO CHANGES in this prompt** - Game gate logic kept as-is (block only on !hasActiveSubscription)

---

## Files Changed (git diff --stat)

```
 __tests__/subscription-flow-fixes.test.tsx         | changes to test assertions
 app/features/home/presentation/dashboard-header.tsx| button condition + status text
 components/layout/top-bar.tsx                      | removed packageName param
 hooks/use-subscription-status-label.ts             | restored priority, removed packageName
 4 files changed
```

---

## TypeScript Check (tsc --noEmit)

```bash
npx tsc --noEmit
```

**Output**: 
```
⠙⠙

Exit Code: 0
```

✅ **0 TypeScript errors**

---

## Test Results

```bash
npm test -- __tests__/subscription-flow-fixes.test.tsx --run
```

**Output**:
```
 Test Files  1 passed (1)
      Tests  11 passed (11)
   Start at  12:48:18
   Duration  4.38s
```

✅ **All 11 tests passing**

**Tests**:
- ✅ (a) 409 "already in progress" - message visible, only ONE request on double-click
- ✅ (b) 409 with active-Daily - block message shows
- ✅ (c) No plan selected - "Choose a plan first" shows
- ✅ (d) Active + pending - game renders, banner absent
- ✅ (e) No plan + pending - banner shows
- ✅ (f) Chip shows tokens when active + pending (not "Payment pending")
- ✅ (f) Shows "Payment pending" only when no active subscription
- ✅ (g) Running game not unmounted on refetch with pending=true
- ✅ **NEW**: Active plan + 1 token + pending false → "1 token left"
- ✅ **NEW**: Active plan + 1 token + pending true → "1 token left" (identical)
- ✅ **NEW**: No plan + pending true → "Payment pending"

---

## Summary of Changes

### What Was Reverted
1. ❌ Top bar chip showing plan name ("Daily") → ✅ Now shows "1 token left"
2. ❌ Dashboard first line showing plan name → ✅ Now shows "1 token left"
3. ❌ packageName parameter in hook → ✅ Removed
4. ❌ Priority showing plan name when active → ✅ Reverted to show tokens

### What Was Kept (Behavior Changes)
1. ✅ Priority 1: "Payment pending" only when `subscriptionPaymentPending && !hasActiveSubscription`
2. ✅ Dashboard button: "Payment Pending" disabled button only when no active subscription
3. ✅ Dashboard status lines: Three lines (tokens/plan/expiry) show when active plan exists
4. ✅ Game gate: Block only on `!hasActiveSubscription`, never unmount running game
5. ✅ Non-blocking note: Shows yellow info box when active plan + pending

### What Was NOT Changed (From Previous Prompt)
1. ✅ Store page purchase dialog 409 handling
2. ✅ Banner text updates after 409 "already in progress"
3. ✅ Store banner visibility (only when no active subscription)
4. ✅ All game page gate logic

---

## Expected UI State

### Scenario: Active Daily plan, 1 token left, pending=true

**Top bar chip**: "1 token left" (green/enabled)

**Dashboard header**:
- Button: "Start Playing" (enabled, not "Payment Pending")
- Line 1: "1 token left"
- Line 2: "Daily plan active"
- Line 3: "Active till 22 Dec 2026"

**Game page**: 
- Renders game details
- Shows yellow note: "A checkout you started is still unpaid. It does not affect your current plan."
- No subscription required banner

**Store page**:
- No payment pending banner (because has active subscription)

---

### Scenario: No active plan, pending=true

**Top bar chip**: "Payment pending" (orange/pending)

**Dashboard header**:
- Button: "Payment Pending" (disabled)
- Status: "Payment pending"

**Game page**: 
- Shows subscription required banner with payment pending message

**Store page**:
- Shows payment pending banner with "Start a new payment" button

---

## Production Readiness

✅ All labels reverted to original text
✅ Both behavior changes preserved
✅ All tests passing (11/11)
✅ TypeScript clean (0 errors)
✅ No breaking changes
✅ Purchase dialog unchanged
✅ Game gate logic unchanged

**Status**: Ready for screenshots and deployment
