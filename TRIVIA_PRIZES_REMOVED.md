# Trivia Prizes - REMOVED (Commented Out)

## Status: ✓ COMMENTED OUT

All trivia prize code has been commented out per request. Code is preserved for potential future use.

---

## Why Removed

Trivia prizes depended on `stageName` field, which was removed when stages were eliminated from the product. Since stages no longer exist, trivia prizes can't function without a redesign.

---

## What Was Commented Out

### 1. `lib/api/admin.ts`

**Types:**
```typescript
// export interface TriviaPrize {
//   id: string;
//   stageName: string;
//   period: "WEEKLY" | "MONTHLY" | string;
//   description: string;
// }

// export interface CreatePrizeRequest {
//   stageName: string;
//   period: "WEEKLY" | "MONTHLY" | string;
//   description: string;
// }
```

**Functions:**
```typescript
// export async function getTriviaPrizes(): Promise<TriviaPrize[]>
// export async function createTriviaPrize(data: CreatePrizeRequest): Promise<MakerCheckerWriteResponse>
```

### 2. `lib/utils/resource-type-mapper.ts`

**Resource type mapping:**
```typescript
// TriviaPrize: {
//   singular: 'Trivia prize',
//   plural: 'Trivia prizes',
//   icon: Gift,
//   colorClass: 'bg-pink-500/15',
//   iconColorClass: 'text-pink-400',
// }
```

---

## What Was NOT Touched

✅ **LeaderboardPrize** - Still active (different from trivia prizes)  
✅ **RewardDraw** - Still active (raffle system, not trivia-specific)  
✅ No UI components were using trivia prizes (nothing to remove)

---

## TypeScript Status

✅ **npx tsc --noEmit:** 0 errors  
✅ No imports broken  
✅ No UI components affected

---

## To Restore Later

If trivia prizes need to be brought back:

1. Uncomment the code blocks in:
   - `lib/api/admin.ts` (types and functions)
   - `lib/utils/resource-type-mapper.ts` (TriviaPrize mapping)

2. Remove the `stageName` dependency:
   - Either make it optional
   - Or replace with a different grouping mechanism
   - Or make prizes global (not tied to any stage)

3. Add UI components in Trivia Setup page to manage prizes

---

**Files Modified:**
- `lib/api/admin.ts` - Commented out TriviaPrize types and functions
- `lib/utils/resource-type-mapper.ts` - Commented out TriviaPrize mapping

**Result:** Trivia prizes are now dormant but recoverable. Code preserved for future use.
