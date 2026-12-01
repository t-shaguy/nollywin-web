# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: create-draw-modal-focus.spec.ts >> Create Draw Modal - Focus Management >> typing in Start Date field maintains focus and accepts full date
- Location: tests\create-draw-modal-focus.spec.ts:84:3

# Error details

```
TimeoutError: page.waitForSelector: Timeout 15000ms exceeded.
Call log:
  - waiting for locator('h1:has-text("Rewards")') to be visible

```

# Page snapshot

```yaml
- generic [active] [ref=f1e1]:
  - generic [ref=f1e4]:
    - button "Back" [ref=f1e5]
    - generic [ref=f1e9]:
      - img "NollyWin" [ref=f1e11]
      - heading "Admin Login" [level=1] [ref=f1e12]
      - paragraph [ref=f1e13]: Access the NollyWin admin dashboard
    - generic [ref=f1e14]:
      - generic [ref=f1e15]:
        - generic [ref=f1e16]: Email Address
        - textbox "admin@nollywin.com" [ref=f1e17]
      - generic [ref=f1e18]:
        - generic [ref=f1e19]: Password
        - generic [ref=f1e20]:
          - textbox "••••••••" [ref=f1e21]
          - button "Show password" [ref=f1e22]
      - button "Login with Password" [ref=f1e26]
      - generic [ref=f1e27]: or
      - button "Login with Magic Link" [ref=f1e32]
  - alert [ref=f1e33]
```

# Test source

```ts
  1   | /**
  2   |  * Create Draw Modal - Focus Trap Bug Test
  3   |  * 
  4   |  * Tests that typing in date fields doesn't cause focus to jump to the close button.
  5   |  * 
  6   |  * Bug: Modal's focus trap re-runs on every re-render, refocusing the first
  7   |  * focusable element (X button), causing typed digits to be lost.
  8   |  * 
  9   |  * Fix: Focus trap only runs ONCE when modal opens, not on form state changes.
  10  |  */
  11  | 
  12  | import { test, expect, Page } from '@playwright/test';
  13  | 
  14  | // Helper: Set up admin auth
  15  | async function setupAdminAuth(page: Page): Promise<void> {
  16  |   // First visit login page to allow localStorage to be set
  17  |   await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
  18  |   
  19  |   // Set up admin session in localStorage
  20  |   await page.evaluate(() => {
  21  |     const adminSession = {
  22  |       accessToken: "mock-admin-token",
  23  |       email: "admin@nollywin.test",
  24  |       role: "MAKER",
  25  |       admin: {
  26  |         email: "admin@nollywin.test",
  27  |         firstName: "Test",
  28  |         lastName: "Admin",
  29  |         role: "MAKER",
  30  |       },
  31  |     };
  32  |     
  33  |     const adminAuthState = {
  34  |       state: {
  35  |         session: adminSession,
  36  |       },
  37  |       version: 0,
  38  |     };
  39  |     
  40  |     localStorage.setItem('admin-auth-store', JSON.stringify(adminAuthState));
  41  |   });
  42  | }
  43  | 
  44  | // Helper: Mock API responses for /admin/rewards page
  45  | async function setupDrawsApiMock(page: Page): Promise<void> {
  46  |   // Mock the GET /api/v1/admin/draws endpoint (empty list)
  47  |   await page.route('**/api/v1/admin/draws**', async (route) => {
  48  |     await route.fulfill({
  49  |       status: 200,
  50  |       contentType: 'application/json',
  51  |       body: JSON.stringify([]),
  52  |     });
  53  |   });
  54  | 
  55  |   // Mock any other admin API calls that might be needed
  56  |   await page.route('**/api/v1/admin/**', async (route) => {
  57  |     // For other admin endpoints, return empty/success responses
  58  |     if (route.request().method() === 'GET') {
  59  |       await route.fulfill({
  60  |         status: 200,
  61  |         contentType: 'application/json',
  62  |         body: JSON.stringify([]),
  63  |       });
  64  |     } else {
  65  |       await route.fulfill({
  66  |         status: 200,
  67  |         contentType: 'application/json',
  68  |         body: JSON.stringify({ success: true }),
  69  |       });
  70  |     }
  71  |   });
  72  | }
  73  | 
  74  | test.describe('Create Draw Modal - Focus Management', () => {
  75  |   test.beforeEach(async ({ page }) => {
  76  |     await setupAdminAuth(page);
  77  |     await setupDrawsApiMock(page);
  78  |     
  79  |     // NOW navigate to the rewards page after auth is set up
  80  |     await page.goto('/admin/rewards');
> 81  |     await page.waitForSelector('h1:has-text("Rewards")', { timeout: 15000 });
      |                ^ TimeoutError: page.waitForSelector: Timeout 15000ms exceeded.
  82  |   });
  83  | 
  84  |   test('typing in Start Date field maintains focus and accepts full date', async ({ page }) => {
  85  |     // Page is already loaded in beforeEach
  86  |     
  87  |     // Open Create Draw modal - button text is exactly "Create Draw"
  88  |     const createButton = page.getByRole('button', { name: 'Create Draw' });
  89  |     await expect(createButton).toBeVisible({ timeout: 5000 });
  90  |     await createButton.click();
  91  |     
  92  |     // Wait for modal to be visible
  93  |     const modal = page.locator('[role="dialog"]');
  94  |     await expect(modal).toBeVisible({ timeout: 5000 });
  95  |     await page.waitForTimeout(500); // Allow focus trap to settle
  96  |     
  97  |     // Find the Start Date input - it's labeled "Start Date"
  98  |     const startDateInput = page.getByLabel(/start date/i);
  99  |     await expect(startDateInput).toBeVisible();
  100 |     
  101 |     // Click the input to focus it
  102 |     await startDateInput.click();
  103 |     
  104 |     // Verify focus is on the input
  105 |     let activeElement = await page.evaluateHandle(() => document.activeElement);
  106 |     let activeTagName = await activeElement.evaluate(el => el.tagName);
  107 |     let activeType = await activeElement.evaluate(el => el.getAttribute('type'));
  108 |     expect(activeTagName).toBe('INPUT');
  109 |     expect(activeType).toBe('date');
  110 |     
  111 |     // Type a full date: 2026-05-15
  112 |     await startDateInput.fill('2026-05-15');
  113 |     
  114 |     // Verify the value was set correctly
  115 |     const startDateValue = await startDateInput.inputValue();
  116 |     expect(startDateValue).toBe('2026-05-15');
  117 |     
  118 |     // Verify focus stayed on the input field (didn't jump to X button)
  119 |     activeElement = await page.evaluateHandle(() => document.activeElement);
  120 |     activeTagName = await activeElement.evaluate(el => el.tagName);
  121 |     activeType = await activeElement.evaluate(el => el.getAttribute('type'));
  122 |     expect(activeTagName).toBe('INPUT');
  123 |     expect(activeType).toBe('date');
  124 |     
  125 |     // Verify the close button does NOT have focus
  126 |     const closeButton = page.locator('[aria-label="Close modal"]');
  127 |     const closeHasFocus = await closeButton.evaluate(el => el === document.activeElement);
  128 |     expect(closeHasFocus).toBe(false);
  129 |   });
  130 | 
  131 |   test('typing in all three date fields maintains focus on each', async ({ page }) => {
  132 |     // Page is already loaded in beforeEach
  133 |     
  134 |     // Open Create Draw modal
  135 |     const createButton = page.getByRole('button', { name: 'Create Draw' });
  136 |     await expect(createButton).toBeVisible({ timeout: 5000 });
  137 |     await createButton.click();
  138 |     
  139 |     const modal = page.locator('[role="dialog"]');
  140 |     await expect(modal).toBeVisible({ timeout: 5000 });
  141 |     await page.waitForTimeout(500);
  142 |     
  143 |     // Test Start Date
  144 |     const startDate = page.getByLabel(/start date/i);
  145 |     await startDate.click();
  146 |     await startDate.fill('2026-06-01');
  147 |     expect(await startDate.inputValue()).toBe('2026-06-01');
  148 |     let focused = await page.evaluateHandle(() => document.activeElement);
  149 |     expect(await focused.evaluate(el => el.getAttribute('type'))).toBe('date');
  150 |     
  151 |     // Test End Date
  152 |     const endDate = page.getByLabel(/end date/i);
  153 |     await endDate.click();
  154 |     await endDate.fill('2026-06-30');
  155 |     expect(await endDate.inputValue()).toBe('2026-06-30');
  156 |     focused = await page.evaluateHandle(() => document.activeElement);
  157 |     expect(await focused.evaluate(el => el.getAttribute('type'))).toBe('date');
  158 |     
  159 |     // Test Draw Date
  160 |     const drawDate = page.getByLabel(/draw date/i);
  161 |     await drawDate.click();
  162 |     await drawDate.fill('2026-07-01');
  163 |     expect(await drawDate.inputValue()).toBe('2026-07-01');
  164 |     focused = await page.evaluateHandle(() => document.activeElement);
  165 |     expect(await focused.evaluate(el => el.getAttribute('type'))).toBe('date');
  166 |     
  167 |     // Verify all values are correct
  168 |     expect(await startDate.inputValue()).toBe('2026-06-01');
  169 |     expect(await endDate.inputValue()).toBe('2026-06-30');
  170 |     expect(await drawDate.inputValue()).toBe('2026-07-01');
  171 |   });
  172 | 
  173 |   test('prevents invalid year (0020) and shows validation error', async ({ page }) => {
  174 |     // Page is already loaded in beforeEach
  175 |     
  176 |     const createButton = page.getByRole('button', { name: 'Create Draw' });
  177 |     await expect(createButton).toBeVisible({ timeout: 5000 });
  178 |     await createButton.click();
  179 |     
  180 |     const modal = page.locator('[role="dialog"]');
  181 |     await expect(modal).toBeVisible({ timeout: 5000 });
```