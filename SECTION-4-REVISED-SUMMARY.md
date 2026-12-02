# Section 4 Revision - Type Filter from Real Data

## Status: IN PROGRESS

## What Changed from Original Section 4

**Original approach (now replaced):**
- Simple type chips dynamically generated from API
- Client-side filtering

**New approach (Section 4 Revised):**
- ONE "Type" dropdown button showing "Type: All" or "Type: {selected}"
- Dropdown menu with options sorted by count (descending)
- Selected type shows as a removable chip next to dropdown
- Server-side filtering via resourceType parameter
- URL query string sync (?type=RaffleDraw)
- 15 explicit resource types with singular/plural labels
- Action labels for all operations (CREATE, UPDATE, etc.)
- Generic message formatter that works for any CamelCase type
- Pagination support (page, size parameters)

## Files Modified

### ✅ lib/utils/resource-type-mapper.ts
- Added all 15 resource types with singular/plural labels
- Changed interface: `label` → `singular` + `plural`
- Added icons: HelpCircle, Tags, Layers, Megaphone, RefreshCw
- Enhanced cleanLabel() to remove UUIDs and id= tokens

### ✅ lib/utils/format-approval-message.ts
- Made generic: replaces ANY known CamelCase type name
- Removes all id=UUID tokens and standalone UUIDs
- Better punctuation cleanup (" (" → ": ")
- Works for SubscriptionPackage, TriviaQuestion, etc., not just Raffle*

### ✅ lib/utils/action-label-mapper.ts (NEW)
- Maps action codes to labels: CREATE → Create, SELECT_WINNERS → Select winners
- 12 known actions + fallback for unknown

### ✅ lib/api/admin.ts
- Added page and size parameters to getChangeRequests()
- Updated JSDoc

### ✅ components/ui/dropdown-menu-simple.tsx (NEW)
- Accessible dropdown with outside-click and Esc handling
- Shows counts next to each option
- 44px minimum touch target

### ⚠️ app/admin/change-requests/page.tsx (PARTIAL)
**Changes applied:**
- Imports updated (DropdownMenuSimple, getActionLabel, XIcon)
- State changed: removed `allRequests`, `availableTypes`; added `typeCounts: Map<string, number>`
- TypeFilter type removed

**Changes still needed:**
1. Add URL sync effect for typeFilter
2. Update loadChangeRequests to:
   - Pass typeFilter to API
   - Fetch type counts once
   - Remove client-side type detection logic
3. Add handleTypeFilterChange function
4. Build typeOptions array from typeCounts
5. Replace Type Filter Chips section with Dropdown + removable chip
6. Update card rendering: use getActionLabel() for facts line
7. Remove filteredRequests (filter server-side)
8. Update Initial load useEffect dependency to include typeFilter

## Next Steps

Since the file got corrupted during incremental edits, the safest approach is:

1. ✅ Restored clean page.tsx from git
2. ✅ Applied imports and state changes
3. **TODO**: Apply the remaining changes carefully in this order:
   - URL sync effect (small, isolated)
   - loadChangeRequests updates (critical, test after)
   - handleTypeFilterChange function (small)
   - typeOptions builder (small)
   - Replace filter UI section (visual, easy to verify)
   - Card rendering updates (small change)
   - Remove filteredRequests (cleanup)

4. Build and test after each change

## Testing Checklist

After all changes applied:
- [ ] Build passes
- [ ] Type dropdown appears with counts
- [ ] Selecting a type filters the list
- [ ] Selected type shows as removable chip
- [ ] Clearing type chip shows all types
- [ ] URL updates with ?type=RaffleDraw
- [ ] Reloading page with ?type= in URL restores filter
- [ ] Action labels appear in cards (not raw codes)
- [ ] Success messages have no "RaffleDraw" text
- [ ] All 15 resource types show correct labels
