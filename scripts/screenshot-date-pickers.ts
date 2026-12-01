/**
 * Screenshot Script - Date Picker Icon Fix Verification
 * 
 * Takes screenshots at 390px and 1440px showing:
 * 1. Create Draw modal with visible calendar icons
 * 2. Date picker popup open in dark theme
 * 3. Reports filter bar with date inputs
 */

import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.join(process.cwd(), 'screenshots', 'date-picker-fix');

// Ensure screenshot directory exists
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function setupAdminAuth(page: any) {
  await page.goto('http://localhost:3000/admin/login');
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

async function setupDrawsApiMock(page: any) {
  await page.route('**/api/v1/admin/draws**', async (route: any) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/api/v1/admin/**', async (route: any) => {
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

async function takeScreenshots() {
  const browser = await chromium.launch({ headless: false });
  
  // Test at 390px (mobile)
  console.log('\n📱 Taking screenshots at 390px (mobile)...');
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobile.newPage();
  
  await setupAdminAuth(mobilePage);
  await setupDrawsApiMock(mobilePage);
  
  // 1. Create Draw modal
  await mobilePage.goto('http://localhost:3000/admin/rewards');
  await mobilePage.waitForSelector('h1:has-text("Rewards")', { timeout: 15000 });
  
  const createButton = mobilePage.getByRole('button', { name: 'Create Draw' });
  await createButton.waitFor({ state: 'visible', timeout: 5000 });
  await createButton.click();
  
  await mobilePage.waitForSelector('[role="dialog"]', { state: 'visible', timeout: 5000 });
  await mobilePage.waitForTimeout(1000);
  
  // Scroll to date fields
  await mobilePage.locator('label:has-text("Start Date")').scrollIntoViewIfNeeded();
  await mobilePage.waitForTimeout(500);
  
  await mobilePage.screenshot({ 
    path: path.join(SCREENSHOT_DIR, '1-mobile-390px-create-draw-modal.png'),
    fullPage: false
  });
  console.log('✅ Saved: 1-mobile-390px-create-draw-modal.png');
  
  // 2. Open date picker
  const startDateInput = mobilePage.getByLabel(/start date/i);
  await startDateInput.click();
  await mobilePage.waitForTimeout(1000); // Wait for picker to open
  
  await mobilePage.screenshot({ 
    path: path.join(SCREENSHOT_DIR, '2-mobile-390px-date-picker-open.png'),
    fullPage: false
  });
  console.log('✅ Saved: 2-mobile-390px-date-picker-open.png');
  
  // Close modal
  const closeButton = mobilePage.locator('[aria-label="Close modal"]');
  await closeButton.click();
  await mobilePage.waitForTimeout(500);
  
  // 3. Reports page
  await mobilePage.goto('http://localhost:3000/admin/reports');
  await mobilePage.waitForSelector('h1:has-text("Reports")', { timeout: 15000 });
  await mobilePage.waitForTimeout(1000);
  
  // Scroll to filter section
  await mobilePage.locator('text=Money Received').scrollIntoViewIfNeeded();
  await mobilePage.waitForTimeout(500);
  
  await mobilePage.screenshot({ 
    path: path.join(SCREENSHOT_DIR, '3-mobile-390px-reports-filters.png'),
    fullPage: false
  });
  console.log('✅ Saved: 3-mobile-390px-reports-filters.png');
  
  await mobile.close();
  
  // Test at 1440px (desktop)
  console.log('\n🖥️  Taking screenshots at 1440px (desktop)...');
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const desktopPage = await desktop.newPage();
  
  await setupAdminAuth(desktopPage);
  await setupDrawsApiMock(desktopPage);
  
  // 1. Create Draw modal
  await desktopPage.goto('http://localhost:3000/admin/rewards');
  await desktopPage.waitForSelector('h1:has-text("Rewards")', { timeout: 15000 });
  
  const createButtonDesktop = desktopPage.getByRole('button', { name: 'Create Draw' });
  await createButtonDesktop.waitFor({ state: 'visible', timeout: 5000 });
  await createButtonDesktop.click();
  
  await desktopPage.waitForSelector('[role="dialog"]', { state: 'visible', timeout: 5000 });
  await desktopPage.waitForTimeout(1000);
  
  await desktopPage.screenshot({ 
    path: path.join(SCREENSHOT_DIR, '4-desktop-1440px-create-draw-modal.png'),
    fullPage: false
  });
  console.log('✅ Saved: 4-desktop-1440px-create-draw-modal.png');
  
  // 2. Open date picker
  const startDateInputDesktop = desktopPage.getByLabel(/start date/i);
  await startDateInputDesktop.click();
  await desktopPage.waitForTimeout(1000);
  
  await desktopPage.screenshot({ 
    path: path.join(SCREENSHOT_DIR, '5-desktop-1440px-date-picker-open.png'),
    fullPage: false
  });
  console.log('✅ Saved: 5-desktop-1440px-date-picker-open.png');
  
  // Close modal
  const closeButtonDesktop = desktopPage.locator('[aria-label="Close modal"]');
  await closeButtonDesktop.click();
  await desktopPage.waitForTimeout(500);
  
  // 3. Reports page
  await desktopPage.goto('http://localhost:3000/admin/reports');
  await desktopPage.waitForSelector('h1:has-text("Reports")', { timeout: 15000 });
  await desktopPage.waitForTimeout(1000);
  
  await desktopPage.screenshot({ 
    path: path.join(SCREENSHOT_DIR, '6-desktop-1440px-reports-filters.png'),
    fullPage: false
  });
  console.log('✅ Saved: 6-desktop-1440px-reports-filters.png');
  
  await desktop.close();
  await browser.close();
  
  console.log('\n✅ All screenshots saved to:', SCREENSHOT_DIR);
  console.log('\nScreenshots taken:');
  console.log('  Mobile (390px):');
  console.log('    - Create Draw modal with visible icons');
  console.log('    - Date picker popup open');
  console.log('    - Reports filters');
  console.log('  Desktop (1440px):');
  console.log('    - Create Draw modal with visible icons');
  console.log('    - Date picker popup open');
  console.log('    - Reports filters');
}

takeScreenshots().catch(console.error);
