# PROMPT B: Gated Controls for Checkers (Read-Only)

## Implementation Status

### Core Infrastructure
- ✅ Created `hooks/use-is-checker.ts` - Hook to check if user is checker (AUTH role)
- ✅ Created `components/admin/view-only-chip.tsx` - Visual indicator for read-only mode
- ✅ Updated `components/layout/admin-sidebar.tsx` - Show all menu items to checkers

### Gated Controls by Screen

#### 1. Rewards / Draws (`app/admin/rewards/page.tsx`)
- [ ] **Create Draw** button (line ~412) - Hidden for checkers, ViewOnlyChip shown
- [ ] **Close Draw** button in detail view - Hidden for checkers
- [ ] **Select Winners** button in detail view - Hidden for checkers

#### 2. Winners (`app/admin/winners/page.tsx`)
- [ ] **Redeem** actions (Redeem Cash, Redeem Item)
- [ ] **Fulfil** actions (Fulfil Cash, Fulfil Item)

#### 3. Packages (`app/admin/packages/page.tsx`)
- [ ] **Add Package** button
- [ ] **Edit** package actions
- [ ] Package active/inactive toggle

#### 4. Trivia Setup (`app/admin/trivia-setup/page.tsx`)
- [ ] **Add Category** button
- [ ] **Add Stage** button
- [ ] **Add Question** button
- [ ] **Bulk Upload CSV** button
- [ ] Prize creation/editing

#### 5. Users (`app/admin/users/page.tsx`)
- [ ] Any edit user actions (if present)

#### 6. Game Settings (`app/admin/game-settings/page.tsx`)
- [ ] **Save** button for settings changes

#### 7. Payment Settings (`app/admin/payment-settings/page.tsx`)
- [ ] **Save** button for callback URL changes

#### 8. Notifications (`app/admin/notifications/page.tsx`)
- [ ] **Send** notification button
- [ ] **Broadcast** button

#### 9. Client Sync (`app/admin/client-sync/page.tsx`)
- [ ] **Refresh from Auth** button
- [ ] **Enable/Disable** client buttons

#### 10. Reports
- [ ] Remove old "no access" blocks that prevented checkers from viewing
- [ ] Keep download buttons accessible

## Write Actions to Keep for Checkers
- ✅ Approve/Reject in Approvals (already working)
- ✅ Download buttons (Prompt A - already accessible)
- ✅ Filters and search
- ✅ Drill-downs
- ✅ Proof and staged-file viewers

## Testing Requirements
- [ ] Playwright test: Checker can view but not edit (Reports, Draws, Winners, Users, Packages, Trivia)
- [ ] Playwright test: Maker still has all buttons
- [ ] Screenshot: Checker views at 390px and 1440px
- [ ] Screenshot: Maker views at 390px and 1440px for comparison
- [ ] No raffle test: Still passing
- [ ] TypeScript, Lint, Build: All clean

## Error Handling
- [ ] 403 from old tabs: Show "You can view this but not change it" message, not red crash

