# subscriptionPaymentPending Usage Report

## Changed Files

### 1. `app/(authenticated)/store/page.tsx` ✅ CHANGED
- **Line 517**: Changed condition to `{dashboard?.subscriptionPaymentPending && !dashboard?.hasActiveSubscription && (`
  - **Why**: Only show pending banner when NO active subscription
  - **Old**: Always showed banner when pending=true
  - **New**: Shows banner only when pending=true AND no active subscription

### 2. `app/features/game/presentation/trivia-flow.tsx` ✅ CHANGED
- **Line 306**: Still reads `const paymentPending = dashboard?.subscriptionPaymentPending ?? false;`
- **Change at details gate**: Block condition changed from `if (!hasActiveSubscription || paymentPending)` to `if (!hasActiveSubscription)`
  - **Why**: Do NOT block game when active plan exists, even if pending=true
  - **Old**: Blocked game if either no subscription OR payment pending
  - **New**: Only blocks if no active subscription; shows non-blocking note if pending with active plan

### 3. `hooks/use-subscription-status-label.ts` ✅ CHANGED
- **Line 70**: Priority changed - now checks `hasActiveSubscription` FIRST
  - **Old Priority 1**: Payment pending → show "Payment pending"
  - **Old Priority 2**: No plan → show "Subscribe"
  - **New Priority 1**: Active plan → show plan name (e.g., "Daily")
  - **New Priority 2**: Payment pending (only when NO active subscription) → show "Payment pending"
  - **Why**: Active plan takes precedence over pending payment

### 4. `lib/utils/subscription-helpers.ts` ✅ CHANGED
- **Removed**: The check for `dashboard.subscriptionPaymentPending` in `canBuyPlan`
  - **Old**: Returned `{allowed: true}` when payment pending
  - **New**: Removed that check entirely; payment pending no longer affects buy logic
  - **Why**: Payment pending should not block purchase attempts

## Unchanged Files (Read-Only)

### 5. `app/(authenticated)/home/page.tsx` ❌ NO CHANGE
- **Line 26**: `const paymentPending = dashboard?.subscriptionPaymentPending ?? false;`
  - **Usage**: Passed to `<DashboardHeader>` and `<ActiveSubscriptionCard>`
  - **Why no change**: Component children handle the logic correctly

### 6. `app/features/home/presentation/dashboard-header.tsx` ❌ NO CHANGE
- **Line 32**: `subscriptionPaymentPending: paymentPending,`
  - **Usage**: Passed to `useSubscriptionStatusLabel` hook
  - **Why no change**: Hook logic was updated to handle priority correctly

### 7. `components/layout/top-bar.tsx` ❌ NO CHANGE
- **Line 24**: `subscriptionPaymentPending: dashboard?.subscriptionPaymentPending ?? false,`
  - **Usage**: Passed to `useSubscriptionStatusLabel` hook
  - **Why no change**: Hook logic was updated to handle priority correctly

### 8. `lib/api/auth.ts` ❌ NO CHANGE
- **Line 283**: Type definition `subscriptionPaymentPending: boolean;`
  - **Why no change**: Backend field definition, unchanged

## Summary

**Files changed**: 4
- `app/(authenticated)/store/page.tsx`
- `app/features/game/presentation/trivia-flow.tsx`
- `hooks/use-subscription-status-label.ts`
- `lib/utils/subscription-helpers.ts`

**Files unchanged**: 4
- `app/(authenticated)/home/page.tsx`
- `app/features/home/presentation/dashboard-header.tsx`
- `components/layout/top-bar.tsx`
- `lib/api/auth.ts`

**Key principle**: Active subscription takes precedence over pending payment in ALL UI logic.
