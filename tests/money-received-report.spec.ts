/**
 * Playwright tests for Money Received Report (Part 2)
 * Tests Overview and Payments sub-tabs with mocked data
 */

import { test, expect, Page } from '@playwright/test';

// Mock data for Overview (income summary)
const mockOverviewData = {
  from: "2026-11-01T00:00:00.000Z",
  to: "2026-11-30T23:59:59.999Z",
  currency: "NGN",
  totalIncome: 7600.00,
  paymentCount: 26,
  bySource: [
    {
      key: "WEB",
      amount: 7600.00,
      count: 26,
      byOrigin: [
        { key: "WEB", amount: 3900.00, count: 13 },
        { key: "MOBILE", amount: 3700.00, count: 13 }
      ]
    }
  ],
  telcoTotal: {
    key: "AIRTIME_AND_USSD",
    amount: 0,
    count: 0,
    byOrigin: []
  },
  byOrigin: [
    { key: "WEB", amount: 3900.00, count: 13 },
    { key: "MOBILE", amount: 3700.00, count: 13 }
  ],
  byProduct: [
    { key: "SUBSCRIPTIONS", amount: 7600.00, count: 26 },
    { key: "TOKEN_TOPUPS", amount: 0, count: 0 },
    { key: "OTHER", amount: 0, count: 0 }
  ],
  byPlan: [
    { packageId: "1", plan: "Monthly", amount: 5000.00, count: 10 },
    { packageId: "2", plan: "Weekly", amount: 1500.00, count: 5 },
    { packageId: "3", plan: "Daily", amount: 1100.00, count: 11 }
  ]
};

// Mock data for Payments list
const mockPaymentsData = {
  page: 0,
  size: 50,
  total: 37,
  summary: {
    attempts: 37,
    successful: 26,
    successRate: 70.3,
    amountCollected: 7600.00,
    byStatus: [
      { status: "PENDING", count: 11, amount: 2700.00 },
      { status: "SUCCESS", count: 26, amount: 7600.00 },
      { status: "FAILED", count: 0, amount: 0 },
      { status: "ABANDONED", count: 0, amount: 0 }
    ]
  },
  byPlan: [
    {
      key: "Daily",
      packageId: "3",
      attempts: 18,
      successful: 11,
      failed: 0,
      abandoned: 0,
      pending: 7,
      successRate: 61.1,
      amountCollected: 1100.00
    },
    {
      key: "Monthly",
      packageId: "1",
      attempts: 14,
      successful: 10,
      failed: 0,
      abandoned: 0,
      pending: 4,
      successRate: 71.4,
      amountCollected: 5000.00
    },
    {
      key: "Weekly",
      packageId: "2",
      attempts: 5,
      successful: 5,
      failed: 0,
      abandoned: 0,
      pending: 0,
      successRate: 100.0,
      amountCollected: 1500.00
    }
  ],
  bySource: [
    {
      key: "WEB",
      packageId: null,
      attempts: 37,
      successful: 26,
      failed: 0,
      abandoned: 0,
      pending: 11,
      successRate: 70.3,
      amountCollected: 7600.00
    }
  ],
  payments: [
    {
      paymentId: "pay1",
      reference: "REF-2026-11-15-001",
      initiatedAt: "2026-11-15T10:30:00.000Z",
      verifiedAt: "2026-11-15T10:31:00.000Z",
      status: "SUCCESS",
      amount: 500.00,
      currency: "NGN",
      product: "SUBSCRIPTIONS",
      packageId: "1",
      plan: "Monthly",
      source: "WEB",
      originChannel: "WEB",
      subscriberId: "sub1",
      name: "John Doe",
      phoneNumber: "+2348012345678",
      email: "john@example.com"
    }
  ]
};

// Mock data for filtered Payments (status filter)
const mockPaymentsFilteredData = {
  ...mockPaymentsData,
  total: 26,
  payments: [
    {
      paymentId: "pay1",
      reference: "REF-2026-11-15-001",
      initiatedAt: "2026-11-15T10:30:00.000Z",
      verifiedAt: "2026-11-15T10:31:00.000Z",
      status: "SUCCESS",
      amount: 500.00,
      currency: "NGN",
      product: "SUBSCRIPTIONS",
      packageId: "1",
      plan: "Monthly",
      source: "WEB",
      originChannel: "WEB",
      subscriberId: "sub1",
      name: "John Doe",
      phoneNumber: "+2348012345678",
      email: "john@example.com"
    }
  ]
};

// Mock data for empty result
const mockEmptyData = {
  page: 0,
  size: 50,
  total: 0,
  summary: {
    attempts: 0,
    successful: 0,
    successRate: null,
    amountCollected: 0,
    byStatus: []
  },
  byPlan: [],
  bySource: [],
  payments: []
};

// Mock packages
const mockPackages = [
  { id: 1, name: "Monthly", durationDays: 30, fee: 500, active: true, attemptsIncluded: 50, attemptsPeriod: "DAILY" },
  { id: 2, name: "Weekly", durationDays: 7, fee: 300, active: true, attemptsIncluded: 50, attemptsPeriod: "DAILY" },
  { id: 3, name: "Daily", durationDays: 1, fee: 100, active: true, attemptsIncluded: 50, attemptsPeriod: "DAILY" }
];

async function setupMocks(page: Page) {
  // Mock packages endpoint
  await page.route('**/api/v1/admin/packages', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockPackages)
    });
  });

  // Mock client token endpoint
  await page.route('**/api/client-token', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: 'mock-client-token' })
    });
  });
}

test.describe('Money Received Report - Overview', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setupMocks(page);
  });

  test('displays overview with income summary data', async ({ page }) => {
    // Mock income summary endpoint
    await page.route('**/api/v1/admin/reports/income*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockOverviewData)
      });
    });

    await page.goto('http://localhost:3000/admin/reports');
    
    // Click Money received tab
    await page.click('text=Money received');
    
    // Should be on Overview sub-tab by default
    await expect(page.locator('text=Overview')).toHaveClass(/primary/);
    
    // Fill date range and apply
    await page.fill('input[type="date"]', '2026-11-01');
    await page.fill('input[type="date"]:nth-of-type(2)', '2026-11-30');
    await page.click('button:has-text("Apply Filters")');
    
    // Wait for data to load
    await page.waitForTimeout(500);
    
    // Check summary tiles
    await expect(page.locator('text=₦7,600.00')).toBeVisible();
    await expect(page.locator('text=26').first()).toBeVisible();
    
    // Check by-plan table
    await expect(page.locator('text=Monthly')).toBeVisible();
    await expect(page.locator('text=Weekly')).toBeVisible();
    await expect(page.locator('text=Daily')).toBeVisible();
    
    // Check by-product section
    await expect(page.locator('text=Subscriptions')).toBeVisible();
    
    // Check by-channel section
    await expect(page.locator('text=Web')).toBeVisible();
    
    // Check by-app section
    await expect(page.locator('text=Web app')).toBeVisible();
    await expect(page.locator('text=Mobile app')).toBeVisible();
  });

  test('displays helper text', async ({ page }) => {
    await page.goto('http://localhost:3000/admin/reports');
    await page.click('text=Money received');
    
    await expect(page.locator('text=Money received counts successful payments')).toBeVisible();
    await expect(page.locator('text=Times are WAT')).toBeVisible();
  });

  test('shows access denied state on 403', async ({ page }) => {
    await page.route('**/api/v1/admin/reports/income*', async (route) => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Forbidden', message: 'Access denied' })
      });
    });

    await page.goto('http://localhost:3000/admin/reports');
    await page.click('text=Money received');
    
    await page.fill('input[type="date"]', '2026-11-01');
    await page.fill('input[type="date"]:nth-of-type(2)', '2026-11-30');
    await page.click('button:has-text("Apply Filters")');
    
    await page.waitForTimeout(500);
    
    await expect(page.locator('text=No access to this report')).toBeVisible();
  });
});

test.describe('Money Received Report - Payments', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setupMocks(page);
  });

  test('displays payments list with filters', async ({ page }) => {
    // Mock payments endpoint
    await page.route('**/api/v1/admin/reports/income/payments*', async (route) => {
      const url = route.request().url();
      if (url.includes('status=SUCCESS')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockPaymentsFilteredData)
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockPaymentsData)
        });
      }
    });

    await page.goto('http://localhost:3000/admin/reports');
    await page.click('text=Money received');
    
    // Switch to Payments sub-tab
    await page.click('button:has-text("Payments")');
    await expect(page.locator('button:has-text("Payments")')).toHaveClass(/primary/);
    
    // Fill date range and apply
    await page.fill('input[type="date"]', '2026-11-01');
    await page.fill('input[type="date"]:nth-of-type(2)', '2026-11-30');
    await page.click('button:has-text("Apply Filters")');
    
    await page.waitForTimeout(500);
    
    // Check summary tiles
    await expect(page.locator('text=37').first()).toBeVisible(); // attempts
    await expect(page.locator('text=70.3%')).toBeVisible(); // success rate
    
    // Check funnel tables
    await expect(page.locator('text=By plan')).toBeVisible();
    await expect(page.locator('text=By channel')).toBeVisible();
    
    // Check payments table
    await expect(page.locator('text=John Doe')).toBeVisible();
    await expect(page.locator('text=REF-2026-11-15-001')).toBeVisible();
    
    // Apply status filter
    await page.selectOption('select:has-text("Status")', 'SUCCESS');
    await page.click('button:has-text("Apply Filters")');
    
    await page.waitForTimeout(500);
    
    // Summary should remain unchanged
    await expect(page.locator('text=37').first()).toBeVisible();
    
    // But list should show filtered count
    await expect(page.locator('text=26 total')).toBeVisible();
  });

  test('displays empty state with null success rate', async ({ page }) => {
    await page.route('**/api/v1/admin/reports/income/payments*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockEmptyData)
      });
    });

    await page.goto('http://localhost:3000/admin/reports');
    await page.click('text=Money received');
    await page.click('button:has-text("Payments")');
    
    await page.fill('input[type="date"]', '2026-11-01');
    await page.fill('input[type="date"]:nth-of-type(2)', '2026-11-30');
    await page.click('button:has-text("Apply Filters")');
    
    await page.waitForTimeout(500);
    
    // Check null success rate shows em dash
    await expect(page.locator('text=—').first()).toBeVisible();
    
    // Check empty state messages
    await expect(page.locator('text=No attempts match these filters')).toBeVisible();
    await expect(page.locator('text=No payments match these filters')).toBeVisible();
  });

  test('displays error state with retry button', async ({ page }) => {
    await page.route('**/api/v1/admin/reports/income/payments*', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error', message: 'Database connection failed' })
      });
    });

    await page.goto('http://localhost:3000/admin/reports');
    await page.click('text=Money received');
    await page.click('button:has-text("Payments")');
    
    await page.fill('input[type="date"]', '2026-11-01');
    await page.fill('input[type="date"]:nth-of-type(2)', '2026-11-30');
    await page.click('button:has-text("Apply Filters")');
    
    await page.waitForTimeout(500);
    
    // Check error message
    await expect(page.locator('text=Database connection failed')).toBeVisible();
    
    // Check retry button
    await expect(page.locator('button:has-text("Retry")')).toBeVisible();
  });

  test('displays 400 error message', async ({ page }) => {
    await page.route('**/api/v1/admin/reports/income/payments*', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ 
          error: 'Bad Request', 
          message: "'from' must be on or before 'to'" 
        })
      });
    });

    await page.goto('http://localhost:3000/admin/reports');
    await page.click('text=Money received');
    await page.click('button:has-text("Payments")');
    
    // Set invalid date range (from > to)
    await page.fill('input[type="date"]', '2026-11-30');
    await page.fill('input[type="date"]:nth-of-type(2)', '2026-11-01');
    await page.click('button:has-text("Apply Filters")');
    
    await page.waitForTimeout(500);
    
    // Check 400 error message
    await expect(page.locator('text=\'from\' must be on or before \'to\'')).toBeVisible();
  });

  test('shows active filter chips with remove button', async ({ page }) => {
    await page.route('**/api/v1/admin/reports/income/payments*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockPaymentsData)
      });
    });

    await page.goto('http://localhost:3000/admin/reports');
    await page.click('text=Money received');
    await page.click('button:has-text("Payments")');
    
    await page.fill('input[type="date"]', '2026-11-01');
    await page.fill('input[type="date"]:nth-of-type(2)', '2026-11-30');
    
    // Apply status filter
    await page.selectOption('select:has-text("Status")', 'SUCCESS');
    
    // Apply search filter
    await page.fill('input[placeholder*="Phone, email"]', 'john@example.com');
    
    await page.click('button:has-text("Apply Filters")');
    await page.waitForTimeout(500);
    
    // Check filter chips are visible
    await expect(page.locator('text=Status: SUCCESS')).toBeVisible();
    await expect(page.locator('text=Search: john@example.com')).toBeVisible();
    
    // Check remove buttons (X icons) are present
    const removeButtons = page.locator('button').filter({ has: page.locator('svg') });
    await expect(removeButtons.first()).toBeVisible();
  });
});

test.describe('Money Received Report - Responsive', () => {
  test('displays correctly on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setupMocks(page);

    await page.route('**/api/v1/admin/reports/income*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockOverviewData)
      });
    });

    await page.goto('http://localhost:3000/admin/reports');
    await page.click('text=Money received');
    
    // Check sub-tabs are visible
    await expect(page.locator('text=Overview')).toBeVisible();
    await expect(page.locator('text=Payments')).toBeVisible();
    
    // Fill date range
    await page.fill('input[type="date"]', '2026-11-01');
    await page.fill('input[type="date"]:nth-of-type(2)', '2026-11-30');
    await page.click('button:has-text("Apply Filters")');
    
    await page.waitForTimeout(500);
    
    // Check tiles are stacked vertically (grid-cols-1)
    const tiles = page.locator('.grid-cols-1');
    await expect(tiles.first()).toBeVisible();
  });
});
