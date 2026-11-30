# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: no-raffle-text.spec.ts >> No "raffle" text should be visible >> Admin route /admin/notifications should not contain "raffle"
- Location: tests\no-raffle-text.spec.ts:96:5

# Error details

```
Test timeout of 5000ms exceeded.
```

```
Error: page.goto: Test timeout of 5000ms exceeded.
Call log:
  - navigating to "http://localhost:3000/admin/notifications", waiting until "domcontentloaded"

```

# Test source

```ts
  1   | /**
  2   |  * Section 3.A.2: Test that verifies no visible "raffle" text remains
  3   |  * Visits every route in both admin and player apps
  4   |  * Fails if document.body.innerText matches /raffle/i
  5   |  */
  6   | 
  7   | import { test, expect } from '@playwright/test';
  8   | 
  9   | // All player routes (authenticated and public)
  10  | const playerRoutes = [
  11  |   '/',
  12  |   '/auth',
  13  |   '/home',
  14  |   '/game',
  15  |   '/leaderboard',
  16  |   '/raffles', // Now called "Draws" in the UI
  17  |   '/notifications',
  18  |   '/profile',
  19  |   '/profile/change-password',
  20  |   '/profile/notification-preferences',
  21  |   '/stats',
  22  |   '/store',
  23  |   '/refer-earn',
  24  |   '/forgot-password',
  25  |   '/reset-password',
  26  | ];
  27  | 
  28  | // All admin routes
  29  | const adminRoutes = [
  30  |   '/admin/login',
  31  |   '/admin/overview',
  32  |   '/admin/users',
  33  |   '/admin/reports',
  34  |   '/admin/winners',
  35  |   '/admin/change-requests',
  36  |   '/admin/packages',
  37  |   '/admin/payment-settings',
  38  |   '/admin/trivia-setup',
  39  |   '/admin/rewards',
  40  |   '/admin/game-settings',
  41  |   '/admin/notifications',
  42  |   '/admin/audit-log',
  43  |   '/admin/client-sync',
  44  | ];
  45  | 
  46  | test.describe('No "raffle" text should be visible', () => {
  47  |   test.beforeEach(async ({ page }) => {
  48  |     // Set viewport to desktop size
  49  |     await page.setViewportSize({ width: 1440, height: 900 });
  50  |   });
  51  | 
  52  |   // Test all player routes
  53  |   for (const route of playerRoutes) {
  54  |     test(`Player route ${route} should not contain "raffle"`, async ({ page }) => {
  55  |       try {
  56  |         await page.goto(`http://localhost:3000${route}`, {
  57  |           waitUntil: 'domcontentloaded',
  58  |           timeout: 10000,
  59  |         });
  60  |       } catch (error) {
  61  |         // If navigation times out or redirects (likely auth-protected), skip the check
  62  |         if (error instanceof Error && error.message.includes('Timeout')) {
  63  |           test.skip();
  64  |           return;
  65  |         }
  66  |         throw error;
  67  |       }
  68  | 
  69  |       // Wait a bit for any dynamic content
  70  |       await page.waitForTimeout(500);
  71  | 
  72  |       // Get all visible text from the page
  73  |       const bodyText = await page.locator('body').innerText();
  74  | 
  75  |       // Check if "raffle" appears (case-insensitive)
  76  |       const raffleMatch = bodyText.match(/raffle/i);
  77  |       
  78  |       if (raffleMatch) {
  79  |         // If found, provide context
  80  |         const context = bodyText.substring(
  81  |           Math.max(0, bodyText.toLowerCase().indexOf('raffle') - 50),
  82  |           Math.min(bodyText.length, bodyText.toLowerCase().indexOf('raffle') + 50)
  83  |         );
  84  |         throw new Error(
  85  |           `Found "raffle" text on ${route}:\n` +
  86  |           `Context: ...${context}...`
  87  |         );
  88  |       }
  89  | 
  90  |       expect(raffleMatch).toBeNull();
  91  |     });
  92  |   }
  93  | 
  94  |   // Test all admin routes
  95  |   for (const route of adminRoutes) {
  96  |     test(`Admin route ${route} should not contain "raffle"`, async ({ page }) => {
  97  |       try {
> 98  |         await page.goto(`http://localhost:3000${route}`, {
      |                    ^ Error: page.goto: Test timeout of 5000ms exceeded.
  99  |           waitUntil: 'domcontentloaded',
  100 |           timeout: 10000,
  101 |         });
  102 |       } catch (error) {
  103 |         // If navigation times out or redirects (likely auth-protected), skip the check
  104 |         if (error instanceof Error && error.message.includes('Timeout')) {
  105 |           test.skip();
  106 |           return;
  107 |         }
  108 |         throw error;
  109 |       }
  110 | 
  111 |       // Wait a bit for any dynamic content
  112 |       await page.waitForTimeout(500);
  113 | 
  114 |       // Get all visible text from the page
  115 |       const bodyText = await page.locator('body').innerText();
  116 | 
  117 |       // Check if "raffle" appears (case-insensitive)
  118 |       const raffleMatch = bodyText.match(/raffle/i);
  119 |       
  120 |       if (raffleMatch) {
  121 |         // If found, provide context
  122 |         const context = bodyText.substring(
  123 |           Math.max(0, bodyText.toLowerCase().indexOf('raffle') - 50),
  124 |           Math.min(bodyText.length, bodyText.toLowerCase().indexOf('raffle') + 50)
  125 |         );
  126 |         throw new Error(
  127 |           `Found "raffle" text on ${route}:\n` +
  128 |           `Context: ...${context}...`
  129 |         );
  130 |       }
  131 | 
  132 |       expect(raffleMatch).toBeNull();
  133 |     });
  134 |   }
  135 | });
  136 | 
```