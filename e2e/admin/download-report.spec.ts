import { test, expect } from '@playwright/test';

test.describe('Download Report - Money Received Payments', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to admin login
    await page.goto('/admin/login');
    
    // Login (adjust credentials based on your test environment)
    await page.fill('input[type="email"]', process.env.TEST_ADMIN_EMAIL || 'admin@test.com');
    await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD || 'test123');
    await page.click('button[type="submit"]');
    
    // Wait for navigation to admin dashboard
    await page.waitForURL(/\/admin/);
    
    // Navigate to Reports > Money Received
    await page.goto('/admin/reports');
    
    // Click on Money Received report
    await page.click('text=Money Received');
    
    // Wait for the report to load
    await expect(page.locator('h2:has-text("Money Received")')).toBeVisible();
  });

  test('should download payments report with correct parameters', async ({ page }) => {
    // Switch to Payments tab
    await page.click('button:has-text("Payments")');
    
    // Set date filters
    const today = new Date();
    const fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
    const toDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    await page.fill('input[type="date"]', fromDate.toISOString().split('T')[0]);
    await page.fill('input[type="date"]:nth-of-type(2)', toDate.toISOString().split('T')[0]);
    
    // Set additional filters
    await page.selectOption('select:has-text("Status")', 'SUCCESS');
    await page.selectOption('select:has-text("Source")', 'WEB');
    
    // Apply filters
    await page.click('button:has-text("Apply Filters")');
    
    // Wait for data to load
    await page.waitForTimeout(1000);
    
    // Set up request interception
    const downloadPromise = page.waitForRequest(request => {
      const url = new URL(request.url());
      return url.pathname.includes('/admin/reports/income/payments');
    });
    
    // Click Download button to open menu
    await page.click('button:has-text("Download")');
    
    // Wait for menu to appear
    await expect(page.locator('text=Download as Excel')).toBeVisible();
    
    // Click Excel download option
    await page.click('text=Download as Excel');
    
    // Wait for the download request
    const request = await downloadPromise;
    const requestUrl = new URL(request.url());
    
    // Assert URL contains format=xlsx
    expect(requestUrl.searchParams.get('format')).toBe('xlsx');
    
    // Assert on-screen filters are sent
    expect(requestUrl.searchParams.get('status')).toBe('SUCCESS');
    expect(requestUrl.searchParams.get('source')).toBe('WEB');
    expect(requestUrl.searchParams.has('from')).toBeTruthy();
    expect(requestUrl.searchParams.has('to')).toBeTruthy();
    
    // Assert page and size are NOT sent
    expect(requestUrl.searchParams.has('page')).toBeFalsy();
    expect(requestUrl.searchParams.has('size')).toBeFalsy();
    
    // Wait for success toast
    await expect(page.locator('text=/Downloaded.*rows/i')).toBeVisible({ timeout: 10000 });
  });

  test('should show error toast on download failure', async ({ page }) => {
    // Switch to Payments tab
    await page.click('button:has-text("Payments")');
    
    // Mock a failed download request
    await page.route('**/admin/reports/income/payments*', route => {
      route.fulfill({
        status: 400,
        body: 'Invalid date range',
      });
    });
    
    // Set invalid date filters
    await page.fill('input[type="date"]', '2024-12-31');
    await page.fill('input[type="date"]:nth-of-type(2)', '2024-01-01');
    
    // Apply filters
    await page.click('button:has-text("Apply Filters")');
    
    // Click Download button
    await page.click('button:has-text("Download")');
    
    // Click CSV download
    await page.click('text=Download as CSV');
    
    // Wait for error toast
    await expect(page.locator('text=/Invalid date range|Failed to download/i')).toBeVisible({ timeout: 5000 });
  });

  test('should download as PDF format', async ({ page }) => {
    // Switch to Payments tab
    await page.click('button:has-text("Payments")');
    
    // Set date filters
    const today = new Date().toISOString().split('T')[0];
    await page.fill('input[type="date"]', today);
    await page.fill('input[type="date"]:nth-of-type(2)', today);
    
    // Apply filters
    await page.click('button:has-text("Apply Filters")');
    
    // Set up request interception
    const downloadPromise = page.waitForRequest(request => {
      const url = new URL(request.url());
      return url.pathname.includes('/admin/reports/income/payments');
    });
    
    // Click Download button
    await page.click('button:has-text("Download")');
    
    // Click PDF download
    await page.click('text=Download as PDF');
    
    // Wait for the download request
    const request = await downloadPromise;
    const requestUrl = new URL(request.url());
    
    // Assert format is pdf
    expect(requestUrl.searchParams.get('format')).toBe('pdf');
  });
});
