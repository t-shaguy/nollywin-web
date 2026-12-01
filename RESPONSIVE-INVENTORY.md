# Responsive Design Route Inventory

Generated: Initial scan
Status: To be tested at 320, 360, 390, 768, 1024, 1440px

## Player App Routes

| Route | Type | Key Components | Modals/Drawers | Status 320 | Status 390 | Status 768 | Status 1024 | Status 1440 |
|-------|------|---------------|----------------|------------|------------|------------|-------------|-------------|
| `/` | Landing | Hero, features | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/auth` | Auth | Login/Register form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/forgot-password` | Auth | Email input form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/reset-password` | Auth | Password reset form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/home` | Dashboard | Stats, chart, subscription card, HowToPlay | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/game` | Game | Trivia interface, timer | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/raffles` | Raffles | Ticket cards, tabs, history list | DrawCountdownModal | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/store` | Store | Package cards, checkout | AirtimePaymentModal, ConfirmDialog | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/leaderboard` | Leaderboard | Rank table, filters | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/stats` | Stats | Charts, metrics | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/refer-earn` | Referral | Referral link, stats | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/notifications` | Notifications | List of notifications | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/profile` | Profile | User info display | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/profile/change-password` | Profile | Password change form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/profile/notification-preferences` | Profile | Preferences form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/payments/callback` | Payment | Callback handler | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |

## Admin App Routes

| Route | Type | Key Components | Modals/Drawers | Status 320 | Status 390 | Status 768 | Status 1024 | Status 1440 |
|-------|------|---------------|----------------|------------|------------|------------|-------------|-------------|
| `/admin/login` | Auth | Login form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/auth/magic-link` | Auth | Magic link handler | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/overview` | Dashboard | Stat cards, charts | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/users` | List | Data table, filters, pagination | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/users/[userId]` | Detail | User detail, tabs | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/winners` | List | Data table, tabs (winners/redemptions), filters | WinnerDetailDrawer, RedeemCashModal, RedeemItemModal, FulfilCashModal, FulfilItemModal | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/change-requests` | List | List cards, filters | ApprovalDetailDrawer | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/trivia-setup` | Form | Trivia config form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/rewards` | CRUD | Data table, filters | AdminModal (add/edit) | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/packages` | CRUD | Package cards | AdminModal (add/edit) | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/game-settings` | Form | Game config form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/payment-settings` | Form | Payment config form | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/notifications` | CRUD | Data table | AdminModal (compose) | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/reports` | List | Data table, date filters | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/audit-log` | List | Data table, filters | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| `/admin/client-sync` | Tool | Sync interface | - | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |

## Shared Components

| Component | Path | Used In | Status 320 | Status 390 | Status 768 | Status 1024 | Status 1440 |
|-----------|------|---------|------------|------------|------------|-------------|-------------|
| **Layout & Navigation** |
| Sidebar (Player) | `components/layout/sidebar.tsx` | Player app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| AdminSidebar | `components/layout/admin-sidebar.tsx` | Admin app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| AdminPageHeader | `components/admin/admin-page-header.tsx` | All admin pages | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| **Tables** |
| DataTable (UI) | `components/ui/data-table.tsx` | Player app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| DataTable (Admin) | `components/admin/data-table.tsx` | Admin app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| AdminTableWrapper | `components/admin/admin-table-wrapper.tsx` | Admin tables | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| **Filters** |
| FilterBar | `components/admin/filter-bar.tsx` | Admin lists | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| FilterPopover | `components/admin/filter-popover.tsx` | Admin lists | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| **Modals & Drawers** |
| Modal (UI) | `components/ui/modal.tsx` | Player app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| AdminModal | `components/admin/admin-modal.tsx` | Admin app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| ConfirmDialog (UI) | `components/ui/confirm-dialog.tsx` | Player app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| ConfirmDialog (Admin) | `components/admin/confirm-dialog.tsx` | Admin app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| DrawCountdownModal | `components/ui/draw-countdown-modal.tsx` | Raffles page | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| AirtimePaymentModal | `app/features/store/presentation/airtime-payment-modal.tsx` | Store page | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| WinnerDetailDrawer | `components/admin/winner-detail-drawer.tsx` | Winners page | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| ApprovalDetailDrawer | `components/admin/approval-detail-drawer.tsx` | Change requests page | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| ApprovalsPreviewDrawer | `components/admin/approvals-preview-drawer.tsx` | Admin app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| WinnerActionModals | `components/admin/winner-action-modals.tsx` | Winners page | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| **Cards** |
| AdminCard | `components/admin/admin-card.tsx` | Admin app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| AdminStatCard | `components/admin/admin-stat-card.tsx` | Admin dashboard | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| StatCard | `components/ui/stat-card.tsx` | Player dashboard | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| CinemaTicketCard | `app/features/raffles/presentation/cinema-ticket-card.tsx` | Raffles page | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| **Forms** |
| Input | `components/ui/input.tsx` | All forms | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| OtpInput | `components/ui/otp-input.tsx` | Auth flows | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| Button | `components/ui/button.tsx` | Everywhere | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| AdminActionButton | `components/admin/admin-action-button.tsx` | Admin app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| BackButton | `components/ui/back-button.tsx` | Navigation | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| **Other** |
| Toast (UI) | `components/ui/toast.tsx` | Player app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| Toast (Admin) | `components/admin/toast.tsx` | Admin app | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |

## Status Legend

- ⏳ Not tested
- ✅ Pass
- ❌ Fail
- 🔧 Fixed

## Notes

- Admin sidebar should become slide-in drawer with menu button below 1024px
- All modals should become bottom sheets (max 90dvh) below 768px
- Tables must scroll horizontally inside cards with sticky first column below 768px
- Touch targets must be 44×44px minimum below 768px
- Filter bars should wrap or collapse into "Filters" sheet below 768px
