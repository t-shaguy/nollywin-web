import { test, expect } from '@playwright/test';

test.describe('Download Menu Screenshots', () => {
  test('capture download menu states at 390px and 1440px', async ({ page, browserName }) => {
    // Only run on chromium to avoid duplicate screenshots
    test.skip(browserName !== 'chromium', 'Screenshots only needed from one browser');

    // Navigate to admin login
    await page.goto('/admin/login');
    
    // Login
    await page.fill('input[type="email"]', process.env.TEST_ADMIN_EMAIL || 'admin@test.com');
    await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD || 'test123');
    await page.click('button[type="submit"]');
    
    // Wait for navigation
    await page.waitForURL(/\/admin/);
    
    // Navigate to Reports
    await page.goto('/admin/reports');
    
    // Click Money Received report
    await page.click('text=Money Received');
    await expect(page.locator('h2:has-text("Money Received")')).toBeVisible();
    
    // Switch to Payments tab
    await page.click('button:has-text("Payments")');
    
    // Set date filters to ensure data loads
    const today = new Date();
    const fromDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const toDate = today;
    
    const inputs = await page.locator('input[type="date"]').all();
    if (inputs.length >= 2) {
      await inputs[0].fill(fromDate.toISOString().split('T')[0]);
      await inputs[1].fill(toDate.toISOString().split('T')[0]);
    }
    
    // Apply filters
    await page.click('button:has-text("Apply Filters")');
    await page.waitForTimeout(1500);

    // ========== 390px WIDTH ==========
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    
    // Open download menu
    await page.click('button:has-text("Download")');
    await expect(page.locator('text=Download as CSV')).toBeVisible();
    
    // Screenshot: Open menu at 390px
    await page.screenshot({
      path: 'screenshots/download-menu-open-390px.png',
      fullPage: false,
    });
    
    // Click CSV to trigger download (mock the download to show success toast)
    await page.route('**/admin/reports/income/payments*format=csv*', async route => {
      await route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="payments-20240315.csv"',
          'X-Export-Rows': '1234',
          'X-Export-Truncated': 'false',
        },
        body: 'test,data\n1,2',
      });
    });
    
    await page.click('text=Download as CSV');
    
    // Wait for success toast
    await expect(page.locator('text=/Downloaded.*1,234.*rows/i')).toBeVisible({ timeout: 5000 });
    
    // Screenshot: Success toast at 390px
    await page.screenshot({
      path: 'screenshots/download-success-toast-390px.png',
      fullPage: false,
    });
    
    // Wait for toast to disappear
    await page.waitForTimeout(3000);
    
    // Trigger error download
    await page.route('**/admin/reports/income/payments*format=xlsx*', async route => {
      await route.fulfill({
        status: 400,
        body: 'Invalid date range: from date must be before to date',
      });
    });
    
    // Open menu again
    await page.click('button:has-text("Download")');
    await expect(page.locator('text=Download as Excel')).toBeVisible();
    
    // Click Excel to trigger error
    await page.click('text=Download as Excel');
    
    // Wait for error toast
    await expect(page.locator('text=/Invalid date range|Failed to download/i')).toBeVisible({ timeout: 5000 });
    
    // Screenshot: Error toast at 390px
    await page.screenshot({
      path: 'screenshots/download-error-toast-390px.png',
      fullPage: false,
    });
    
    // Wait for toast to disappear
    await page.waitForTimeout(3000);

    // ========== 1440px WIDTH ==========
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(500);
    
    // Open download menu
    await page.click('button:has-text("Download")');
    await expect(page.locator('text=Download as PDF')).toBeVisible();
    
    // Screenshot: Open menu at 1440px
    await page.screenshot({
      path: 'screenshots/download-menu-open-1440px.png',
      fullPage: false,
    });
    
    // Mock successful PDF download
    await page.route('**/admin/reports/income/payments*format=pdf*', async route => {
      await route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="payments-report.pdf"',
          'X-Export-Rows': '5678',
          'X-Export-Truncated': 'false',
        },
        body: '%PDF-1.4\ntest',
      });
    });
    
    await page.click('text=Download as PDF');
    
    // Wait for success toast
    await expect(page.locator('text=/Downloaded.*5,678.*rows/i')).toBeVisible({ timeout: 5000 });
    
    // Screenshot: Success toast at 1440px
    await page.screenshot({
      path: 'screenshots/download-success-toast-1440px.png',
      fullPage: false,
    });
    
    // Wait for toast to disappear
    await page.waitForTimeout(3000);
    
    // Trigger error again
    await page.route('**/admin/reports/income/payments*format=csv*', async route => {
      await route.fulfill({
        status: 429,
        body: 'Rate limit exceeded. Please try again in 60 seconds.',
      });
    });
    
    // Open menu
    await page.click('button:has-text("Download")');
    await page.click('text=Download as CSV');
    
    // Wait for error toast
    await expect(page.locator('text=/Rate limit|Failed to download/i')).toBeVisible({ timeout: 5000 });
    
    // Screenshot: Error toast at 1440px
    await page.screenshot({
      path: 'screenshots/download-error-toast-1440px.png',
      fullPage: false,
    });
  });
});
