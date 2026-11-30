# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: no-raffle-text.spec.ts >> No "raffle" text should be visible >> Player route /refer-earn should not contain "raffle"
- Location: tests\no-raffle-text.spec.ts:54:5

# Error details

```
Test timeout of 5000ms exceeded.
```

```
Error: locator.innerText: Test timeout of 5000ms exceeded.
Call log:
  - waiting for locator('body')

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - complementary [ref=e3]:
    - link [ref=e4] [cursor=pointer]:
      - /url: /home
      - img "NollyWin" [ref=e5]
    - navigation [ref=e6]:
      - link "Dashboard" [ref=e7] [cursor=pointer]:
        - /url: /home
      - link "Play Trivia" [ref=e10] [cursor=pointer]:
        - /url: /store
      - link "Packages" [ref=e13] [cursor=pointer]:
        - /url: /store
      - link "Leaderboard" [ref=e16] [cursor=pointer]:
        - /url: /leaderboard
      - link "Draws" [ref=e23] [cursor=pointer]:
        - /url: /raffles
      - link "Profile" [ref=e26] [cursor=pointer]:
        - /url: /profile
    - button "Logout" [ref=e30]
  - generic [ref=e34]:
    - generic [ref=e36]:
      - button "Subscribe" [ref=e37]
      - link "Notifications" [ref=e38] [cursor=pointer]:
        - /url: /notifications
    - generic [ref=e45]:
      - generic [ref=e46]:
        - generic [ref=e47]:
          - heading "Welcome back, Player!" [level=1] [ref=e48]
          - paragraph [ref=e49]: Here is your progress this week.
        - link [ref=e52] [cursor=pointer]:
          - /url: /store
          - button "Get a Plan" [ref=e53]
      - generic [ref=e72]:
        - generic [ref=e74]:
          - generic [ref=e75]:
            - generic [ref=e76]: Performance History
            - generic [ref=e80]:
              - button "Line" [ref=e81]
              - button "Bar" [ref=e82]
          - paragraph [ref=e87]: Play a few rounds to see your performance here
        - generic [ref=e89]:
          - heading "Active Subscription" [level=2] [ref=e90]
          - generic [ref=e91]:
            - paragraph [ref=e95]: No active plan
            - paragraph [ref=e96]: No expiry date
            - link "Choose a Plan" [ref=e97] [cursor=pointer]:
              - /url: /store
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
> 73  |       const bodyText = await page.locator('body').innerText();
      |                                                   ^ Error: locator.innerText: Test timeout of 5000ms exceeded.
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
  98  |         await page.goto(`http://localhost:3000${route}`, {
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