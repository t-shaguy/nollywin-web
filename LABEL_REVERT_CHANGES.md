# Label Revert Changes - This Prompt Only

## Files Changed in This Prompt

### 1. hooks/use-subscription-status-label.ts
**Changes**:
- Removed `packageName` parameter from interface
- Restored original priority order with ONE behavioral change:
  - Priority 1: "Payment pending" only when `subscriptionPaymentPending && !hasActiveSubscription`
  - Priority 2-5: Unchanged (Subscribe, No tokens left, N tokens left, Unlimited)
- Reverted labels to show token counts ("1 token left", "5 tokens left", "Unlimited") instead of plan names

### 2. components/layout/top-bar.tsx
**Changes**:
- Removed `packageName: dashboard?.subscription?.packageName ?? null` parameter
- Top bar chip now shows token count (e.g., "1 token left") instead of plan name

### 3. app/features/home/presentation/dashboard-header.tsx
**Changes**:
- Removed `packageName` parameter from `useSubscriptionStatusLabel` call
- Changed button condition from `{paymentPending ?` to `{paymentPending && !hasActiveSubscription ?`
- Changed status text condition from `else if (paymentPending)` to `else if (paymentPending && !hasActiveSubscription)`
- Dashboard now shows three lines:
  - Line 1: "1 token left" (from unified label)
  - Line 2: "Daily plan active"
  - Line 3: "Active till 22 Dec 2026"

### 4. __tests__/subscription-flow-fixes.test.tsx
**Changes**:
- Updated test (f) to assert "1 token left" instead of "Daily"
- Added 3 new tests:
  - Active plan + 1 token + pending false → "1 token left"
  - Active plan + 1 token + pending true → "1 token left" (same)
  - No plan + pending true → "Payment pending"
- Fixed test (a) timing issue

## Files NOT Changed (From Previous Prompt)

### Kept Unchanged:
- `app/(authenticated)/store/page.tsx` - Purchase dialog 409 handling, banner text
- `app/features/game/presentation/trivia-flow.tsx` - Game gate logic (block only on !hasActiveSubscription)
- `lib/utils/subscription-helpers.ts` - canBuyPlan function

## Summary

**Total files changed in this prompt**: 4
- hooks/use-subscription-status-label.ts
- components/layout/top-bar.tsx
- app/features/home/presentation/dashboard-header.tsx
- __tests__/subscription-flow-fixes.test.tsx

**Key principle**: Reverted all label/wording changes while preserving the two behavior changes:
1. Payment pending state only blocks/shows when NO active subscription
2. Active plan + pending shows normal UI with tokens, not "Payment pending"
