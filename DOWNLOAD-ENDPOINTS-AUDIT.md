# Download Endpoints Audit

All DownloadMenu usages audited to ensure correct URL construction with `/api/v1` prefix.

## Audit Table

| File | Line | Endpoint Path Passed | Final URL Called | Status |
|------|------|---------------------|------------------|--------|
| `app/admin/change-requests/page.tsx` | 481 | `/admin/change-requests` | `/core-api/api/v1/admin/change-requests?format=...` | ✅ Fixed |
| `app/admin/client-sync/page.tsx` | 189 | `/admin/clients/sync` | `/core-api/api/v1/admin/clients/sync?format=...` | ✅ Fixed |
| `app/admin/packages/page.tsx` | 174 | `/admin/packages` | `/core-api/api/v1/admin/packages?format=...` | ✅ Fixed |
| `app/admin/reports/page.tsx` | 487 | `/admin/reports/subscriptions/summary` | `/core-api/api/v1/admin/reports/subscriptions/summary?format=...` | ✅ Fixed |
| `app/admin/reports/page.tsx` | 495 | `/admin/reports/subscriptions` | `/core-api/api/v1/admin/reports/subscriptions?format=...` | ✅ Fixed |
| `app/admin/trivia-setup/page.tsx` | 247 | `/admin/trivia/categories` | `/core-api/api/v1/admin/trivia/categories?format=...` | ✅ Fixed |
| `app/admin/trivia-setup/page.tsx` | 291 | `/admin/trivia/stages` | `/core-api/api/v1/admin/trivia/stages?format=...` | ✅ Fixed |
| `app/admin/trivia-setup/page.tsx` | 336 | `/admin/trivia/prizes` | `/core-api/api/v1/admin/trivia/prizes?format=...` | ✅ Fixed |
| `app/admin/trivia-setup/page.tsx` | 352 | `/admin/trivia/questions` | `/core-api/api/v1/admin/trivia/questions?format=...` | ✅ Fixed |
| `app/admin/users/page.tsx` | 147 | `/admin/users` | `/core-api/api/v1/admin/users?format=...` | ✅ Fixed |
| `app/admin/rewards/page.tsx` | 466 | `/admin/rewards/draws` | `/core-api/api/v1/admin/rewards/draws?format=...` | ✅ Fixed |
| `app/admin/rewards/page.tsx` | 1104 | `/admin/rewards/draws/${id}/standings` | `/core-api/api/v1/admin/rewards/draws/${id}/standings?format=...` | ✅ Fixed |
| `app/admin/rewards/page.tsx` | 1186 | `/admin/rewards/draws/${id}/winners` | `/core-api/api/v1/admin/rewards/draws/${id}/winners?format=...` | ✅ Fixed |
| `app/admin/winners/page.tsx` | 324 | `/admin/rewards/winners` | `/core-api/api/v1/admin/rewards/winners?format=...` | ✅ Fixed |
| `app/admin/winners/page.tsx` | 324 | `/admin/reports/raffles/redemptions` | `/core-api/api/v1/admin/reports/raffles/redemptions?format=...` | ✅ Fixed |
| `components/admin/reports/draws-report.tsx` | 415 | `/admin/reports/raffles/draws` | `/core-api/api/v1/admin/reports/raffles/draws?format=...` | ✅ Fixed |
| `components/admin/reports/draws-report.tsx` | 657 | `/admin/reports/raffles/draws/${id}/plans` | `/core-api/api/v1/admin/reports/raffles/draws/${id}/plans?format=...` | ✅ Fixed |
| `components/admin/reports/draws-report.tsx` | 876 | `/admin/reports/raffles/draws/${id}/leaderboard` | `/core-api/api/v1/admin/reports/raffles/draws/${id}/leaderboard?format=...` | ✅ Fixed |
| `components/admin/reports/money-received-report.tsx` | 367 | `/admin/reports/income` | `/core-api/api/v1/admin/reports/income?format=...` | ✅ Fixed |
| `components/admin/reports/money-received-report.tsx` | 476 | `/admin/reports/income/payments` | `/core-api/api/v1/admin/reports/income/payments?format=...` | ✅ Fixed |

## Summary

- **Total endpoints audited**: 20
- **Fixed by root solution**: 20 (100%)
- **Method**: Updated `lib/api/download-report.ts` to use same URL construction pattern as `adminApiClient`
- **Path handling**: Automatically adds `/api/v1` prefix if not present, prevents doubling if already present

## URL Construction Pattern

```typescript
// Before (WRONG - missing /api/v1):
const url = `/core-api${path}?${queryParams}`;
// Result: /core-api/admin/rewards/winners → 404

// After (CORRECT - with /api/v1):
const normalizedPath = normalizeEndpointPath(path); // Adds /api/v1 if missing
const url = `${API_BASE_URL}${normalizedPath}?${queryParams}`;
// Result: /core-api/api/v1/admin/rewards/winners → 200
```

## Filter Handling

All downloads correctly:
- ✅ Include `format` parameter (csv/xlsx/pdf)
- ✅ Include all non-empty filter values
- ✅ **Never** include `page` parameter
- ✅ **Never** include `size` parameter
- ✅ Omit `undefined`, `null`, and empty string values

## Example URLs

### Winners Download (with filters)
```
/core-api/api/v1/admin/rewards/winners?format=xlsx&status=PENDING&prizeType=CASH&from=2024-01-01
```

### Users Download (no filters)
```
/core-api/api/v1/admin/users?format=csv
```

### Payments Download (mixed filters, page/size excluded)
```
/core-api/api/v1/admin/reports/income/payments?format=pdf&from=2024-01-01T00:00:00Z&to=2024-01-31T23:59:59Z&status=SUCCESS&source=WEB
```
Note: Even if caller passes `page=5` and `size=50`, they are stripped out.
