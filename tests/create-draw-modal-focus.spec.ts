/**
 * Create Draw Modal - Focus Trap Bug Test
 * 
 * Tests that typing in date fields doesn't cause focus to jump to the close button.
 * 
 * Bug: Modal's focus trap re-runs on every re-render, refocusing the first
 * focusable element (X button), causing typed digits to be lost.
 * 
 * Fix: Focus trap only runs ONCE when modal opens, not on form state changes.
 */

import { test, expect, Page } from '@playwright/test';

// Helper: Set up admin auth
async function setupAdminAuth(page: Page): Promise<void> {
  // First visit login page to allow localStorage to be set
  await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
  
  // Set up admin session in localStorage
  await page.evaluate(() => {
    const adminSession = {
      accessToken: "mock-admin-token",
      email: "admin@nollywin.test",
      role: "MAKER",
      admin: {
        email: "admin@nollywin.test",
        firstName: "Test",
        lastName: "Admin",
        role: "MAKER",
      },
    };
    
    const adminAuthState = {
      state: {
        session: adminSession,
      },
      version: 0,
    };
    
    localStorage.setItem('admin-auth-store', JSON.stringify(adminAuthState));
  });
}

// Helper: Mock API responses for /admin/rewards page
async function setupDrawsApiMock(page: Page): Promise<void> {
  // Mock the GET /api/v1/admin/draws endpoint (empty list)
  await page.route('**/api/v1/admin/draws**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  // Mock any other admin API calls that might be needed
  await page.route('**/api/v1/admin/**', async (route) => {
    // For other admin endpoints, return empty/success responses
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    }
  });
}

test.describe('Create Draw Modal - Focus Management', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminAuth(page);
    await setupDrawsApiMock(page);
    
    // NOW navigate to the rewards page after auth is set up
    await page.goto('/admin/rewards');
    await page.waitForSelector('h1:has-text("Rewards")', { timeout: 15000 });
  });

  test('typing in Start Date field maintains focus and accepts full date', async ({ page }) => {
    // Page is already loaded in beforeEach
    
    // Open Create Draw modal - button text is exactly "Create Draw"
    const createButton = page.getByRole('button', { name: 'Create Draw' });
    await expect(createButton).toBeVisible({ timeout: 5000 });
    await createButton.click();
    
    // Wait for modal to be visible
    const modal = page.locator('[role="dialog"]');
    await expect(modal).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500); // Allow focus trap to settle
    
    // Find the Start Date input - it's labeled "Start Date"
    const startDateInput = page.getByLabel(/start date/i);
    await expect(startDateInput).toBeVisible();
    
    // Click the input to focus it
    await startDateInput.click();
    
    // Verify focus is on the input
    let activeElement = await page.evaluateHandle(() => document.activeElement);
    let activeTagName = await activeElement.evaluate(el => el?.tagName);
    let activeType = await activeElement.evaluate(el => el?.getAttribute('type'));
    expect(activeTagName).toBe('INPUT');
    expect(activeType).toBe('date');
    
    // Type a full date: 2026-05-15
    await startDateInput.fill('2026-05-15');
    
    // Verify the value was set correctly
    const startDateValue = await startDateInput.inputValue();
    expect(startDateValue).toBe('2026-05-15');
    
    // Verify focus stayed on the input field (didn't jump to X button)
    activeElement = await page.evaluateHandle(() => document.activeElement);
    activeTagName = await activeElement.evaluate(el => el?.tagName);
    activeType = await activeElement.evaluate(el => el?.getAttribute('type'));
    expect(activeTagName).toBe('INPUT');
    expect(activeType).toBe('date');
    
    // Verify the close button does NOT have focus
    const closeButton = page.locator('[aria-label="Close modal"]');
    const closeHasFocus = await closeButton.evaluate(el => el === document.activeElement);
    expect(closeHasFocus).toBe(false);
  });

  test('typing in all three date fields maintains focus on each', async ({ page }) => {
    // Page is already loaded in beforeEach
    
    // Open Create Draw modal
    const createButton = page.getByRole('button', { name: 'Create Draw' });
    await expect(createButton).toBeVisible({ timeout: 5000 });
    await createButton.click();
    
    const modal = page.locator('[role="dialog"]');
    await expect(modal).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);
    
    // Test Start Date
    const startDate = page.getByLabel(/start date/i);
    await startDate.click();
    await startDate.fill('2026-06-01');
    expect(await startDate.inputValue()).toBe('2026-06-01');
    let focused = await page.evaluateHandle(() => document.activeElement);
    expect(await focused.evaluate(el => el?.getAttribute('type'))).toBe('date');
    
    // Test End Date
    const endDate = page.getByLabel(/end date/i);
    await endDate.click();
    await endDate.fill('2026-06-30');
    expect(await endDate.inputValue()).toBe('2026-06-30');
    focused = await page.evaluateHandle(() => document.activeElement);
    expect(await focused.evaluate(el => el?.getAttribute('type'))).toBe('date');
    
    // Test Draw Date
    const drawDate = page.getByLabel(/draw date/i);
    await drawDate.click();
    await drawDate.fill('2026-07-01');
    expect(await drawDate.inputValue()).toBe('2026-07-01');
    focused = await page.evaluateHandle(() => document.activeElement);
    expect(await focused.evaluate(el => el?.getAttribute('type'))).toBe('date');
    
    // Verify all values are correct
    expect(await startDate.inputValue()).toBe('2026-06-01');
    expect(await endDate.inputValue()).toBe('2026-06-30');
    expect(await drawDate.inputValue()).toBe('2026-07-01');
  });

  test('prevents invalid year (0020) and shows validation error', async ({ page }) => {
    // Page is already loaded in beforeEach
    
    const createButton = page.getByRole('button', { name: 'Create Draw' });
    await expect(createButton).toBeVisible({ timeout: 5000 });
    await createButton.click();
    
    const modal = page.locator('[role="dialog"]');
    await expect(modal).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);
    
    // Fill form with valid prize name
    const prizeNameInput = page.getByLabel(/prize name/i);
    await prizeNameInput.fill('Test Prize');
    
    const scheduleInput = page.getByLabel(/schedule label/i);
    await scheduleInput.fill('Monthly');
    
    // Try to set a date with year 2020 (before 2026)
    const startDate = page.getByLabel(/start date/i);
    await startDate.click();
    await startDate.fill('2020-05-15');
    
    // Fill other required fields to trigger validation
    const endDate = page.getByLabel(/end date/i);
    await endDate.fill('2020-06-15');
    
    const drawDate = page.getByLabel(/draw date/i);
    await drawDate.fill('2020-07-01');
    
    // Click submit to trigger validation
    const submitButton = page.getByRole('button', { name: /submit for approval/i });
    await submitButton.click();
    
    // Should show validation error for year < 2026
    await expect(page.locator('text=/must be in 2026 or later/i')).toBeVisible({ timeout: 3000 });
  });

  test('month selector quick-fill maintains focus trap integrity', async ({ page }) => {
    // Page is already loaded in beforeEach
    
    const createButton = page.getByRole('button', { name: 'Create Draw' });
    await expect(createButton).toBeVisible({ timeout: 5000 });
    await createButton.click();
    
    const modal = page.locator('[role="dialog"]');
    await expect(modal).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);
    
    // Use the month selector - look for input[type="month"]
    const monthSelector = page.locator('input[type="month"]');
    await monthSelector.click();
    await monthSelector.fill('2026-08');
    
    // Verify all three date fields were populated
    const startDate = page.getByLabel(/start date/i);
    const endDate = page.getByLabel(/end date/i);
    const drawDate = page.getByLabel(/draw date/i);
    
    expect(await startDate.inputValue()).toBe('2026-08-01');
    expect(await endDate.inputValue()).toBe('2026-08-31');
    expect(await drawDate.inputValue()).toBe('2026-09-01');
    
    // Verify we can still type in the date fields after quick-fill
    await startDate.click();
    await startDate.fill('2026-08-15');
    expect(await startDate.inputValue()).toBe('2026-08-15');
    
    // Verify focus didn't jump
    const focused = await page.evaluateHandle(() => document.activeElement);
    expect(await focused.evaluate(el => el?.getAttribute('type'))).toBe('date');
  });

  test('focus returns to trigger button when modal closes', async ({ page }) => {
    // Page is already loaded in beforeEach
    
    // Find and remember the create button
    const createButton = page.getByRole('button', { name: 'Create Draw' });
    await expect(createButton).toBeVisible({ timeout: 5000 });
    
    // Open modal
    await createButton.click();
    const modal = page.locator('[role="dialog"]');
    await expect(modal).toBeVisible({ timeout: 5000 });
    
    // Close modal via X button
    const closeButton = page.locator('[aria-label="Close modal"]');
    await closeButton.click();
    
    // Wait for modal to close
    await expect(modal).toBeHidden({ timeout: 2000 });
    
    // Verify focus returned to create button
    await page.waitForTimeout(100);
    const focused = await page.evaluateHandle(() => document.activeElement);
    const focusedText = await focused.evaluate(el => el?.textContent);
    expect(focusedText).toContain('Create');
  });
});

test.describe('Other Admin Modals - Focus Management', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminAuth(page);
    await setupDrawsApiMock(page);
  });

  test('Packages modal maintains focus while typing', async ({ page }) => {
    await page.goto('/admin/packages');
    await page.waitForLoadState('networkidle');
    
    // Look for Add Package button
    const addButton = page.getByRole('button', { name: /add|create/i }).first();
    if (await addButton.isVisible()) {
      await addButton.click();
      
      await page.waitForSelector('[role="dialog"]', { state: 'visible', timeout: 3000 });
      await page.waitForTimeout(500);
      
      // Find first input
      const firstInput = page.locator('input[type="text"], input[type="number"]').first();
      if (await firstInput.isVisible()) {
        await firstInput.click();
        await firstInput.fill('Test Package');
        
        // Verify focus stayed on input
        const focused = await page.evaluateHandle(() => document.activeElement);
        const tagName = await focused.evaluate(el => el?.tagName);
        expect(tagName).toBe('INPUT');
      }
    }
  });

  test('Notifications modal maintains focus while typing', async ({ page }) => {
    await page.goto('/admin/notifications');
    await page.waitForLoadState('networkidle');
    
    // Look for Compose/Send button
    const composeButton = page.getByRole('button', { name: /compose|send|create/i }).first();
    if (await composeButton.isVisible()) {
      await composeButton.click();
      
      await page.waitForSelector('[role="dialog"]', { state: 'visible', timeout: 3000 });
      await page.waitForTimeout(500);
      
      // Find first input or textarea
      const firstInput = page.locator('input, textarea').first();
      if (await firstInput.isVisible()) {
        await firstInput.click();
        await firstInput.fill('Test message');
        
        // Verify focus stayed on input
        const focused = await page.evaluateHandle(() => document.activeElement);
        const tagName = await focused.evaluate(el => el?.tagName);
        expect(['INPUT', 'TEXTAREA']).toContain(tagName);
      }
    }
  });
});
