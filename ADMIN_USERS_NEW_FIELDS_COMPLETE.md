# Admin Users - New Backend Fields - COMPLETE ✓

## Changes Applied

### 1. Types Updated (lib/api/admin.ts)

**AdminUserListItem:**
- ✓ Removed `plan: string` field
- ✓ Added `totalPoints: number` field
- ✓ Kept `subscriptionStatus`, `packageName`

**AdminUserListResponse:**
- ✓ Added `totals` object with:
  - `activeUsers: number`
  - `totalTokens: number`
  - `unlimitedUsers: number`

**Subscription type (user detail page):**
- ✓ Added optional fields:
  - `attemptsIncluded?: number`
  - `attemptsUsed?: number`
  - `attemptsRemaining?: number`
  - `resetsAt?: string`

### 2. Users List Page (app/admin/users/page.tsx)

**Stat Cards:**
- ✓ Total Users = `response.total`
- ✓ Active Players = `response.totals.activeUsers`
- ✓ Total Tokens = `response.totals.totalTokens`
- ✓ Show "Unlimited: N" under Total Tokens only if `totals.unlimitedUsers > 0`
- ✓ Removed client-side calculation code

**Users Table:**
- ✓ Added Points column showing `user.totalPoints` with thousands separators
- ✓ Plan column shows `user.packageName` only, "None" if null
- ✓ Removed references to `user.plan` field

**Filters:**
- ✓ Updated plan filter logic to use `user.packageName`

### 3. User Detail Page (app/admin/users/[userId]/page.tsx)

**Subscription Cards:**
- ✓ Show "Tokens: <remaining> of <included> left" when `attemptsIncluded` available
- ✓ Show "Refills <date, time WAT>" second line when `resetsAt < expiresAt`
- ✓ Show nothing if attempts fields are missing (backwards compatible)
- ✓ Status text shows exactly what API sends (no override)
- ✓ Older subscriptions without attempts fields still show tokensGranted data

**Display Logic:**
```typescript
// New format (Daily package with daily reset):
Tokens: 3 of 5 left
Refills 16 Jan 2024, 00:00 WAT

// Weekly/Monthly (no daily reset, resetsAt after expiresAt):
Tokens: 35 of 50 left
(No refills line)

// Older subscriptions (no attempts fields):
Tokens Granted: 48 / 50 used (2 left)
```

### 4. Test Coverage (__tests__/admin-users-new-fields.test.tsx)

✓ **5 tests PASSING:**
1. GET /api/v1/admin/users response shape (totals, entries with totalPoints)
2. Subscription with resetsAt before expiresAt (Daily - shows refill)
3. Subscription without attempts fields (older format)
4. Weekly subscription - resetsAt after expiresAt (no refill shown)
5. Totals with zero unlimitedUsers (UI hides "Unlimited: 0")

**Mock Data Shapes:**
```json
{
  "page": 0,
  "entries": [
    {
      "authUserId": "fa937d9e-...",
      "subscriptionStatus": "ACTIVE",
      "packageName": "Daily",
      "tokenBalance": 15,
      "totalPoints": 2500,
      ...
    }
  ],
  "size": 50,
  "total": 128,
  "totals": {
    "activeUsers": 45,
    "totalTokens": 1250,
    "unlimitedUsers": 3
  }
}
```

```json
{
  "id": "sub_123",
  "packageName": "Daily",
  "attemptsIncluded": 5,
  "attemptsUsed": 2,
  "attemptsRemaining": 3,
  "resetsAt": "2024-01-16T00:00:00+01:00",
  "expiresAt": "2024-01-16T23:59:59+01:00"
}
```

## Verification

### TypeScript
```bash
npm run build
```
**Result:** ✓ 0 errors, build passes

### Tests
```bash
npx vitest run __tests__/admin-users-new-fields.test.tsx
```
**Result:** ✓ 5/5 tests PASSED

## Files Modified

1. `lib/api/admin.ts` - Updated types
2. `app/admin/users/page.tsx` - Stat cards, table Points column, removed plan field
3. `app/admin/users/[userId]/page.tsx` - Subscription cards with attempts/resets display
4. `__tests__/admin-users-new-fields.test.tsx` - Test suite with real JSON shapes

## Next Steps

Screenshots required:
1. Admin Users list at 1440px (showing Points column, stat cards)
2. Admin Users list at 390px (responsive view)
3. User detail page at 1440px (showing subscription with "Tokens: X of Y left" + Refills)
4. User detail page at 390px (responsive view)

Run dev server and capture these for responsive-design proof.
