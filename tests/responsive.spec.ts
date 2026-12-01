/**
 * Responsive Design Tests
 * 
 * Tests all routes and components at required breakpoints:
 * 320, 360, 390, 768, 1024, 1440px
 * 
 * Requirements from .kiro/steering/responsive-design.md:
 * - No horizontal page scrolling (only inside tables/code cards)
 * - 44×44px minimum touch targets on phones
 * - No clipped or overlapping text
 * - Modals become bottom sheets on phones
 * - Admin sidebar becomes drawer below 1024px
 */

import { test, expect, Page } from '@playwright/test';
import path from 'path';
import fs from 'fs';

// Test breakpoints
const BREAKPOINTS = {
  phone320: { width: 320, height: 568, name: '320px' },
  phone360: { width: 360, height: 640, name: '360px' },
  phone390: { width: 390, height: 844, name: '390px' },
  phoneLandscape: { width: 844, height: 390, name: '844x390' },
  tablet: { width: 768, height: 1024, name: '768px' },
  laptop: { width: 1024, height: 768, name: '1024px' },
  desktop: { width: 1440, height: 900, name: '1440px' },
} as const;

// Touch widths where 44px minimum applies
const TOUCH_WIDTHS = [320, 360, 390];

// Routes to test
const PLAYER_ROUTES = [
  { path: '/', name: 'Landing' },
  { path: '/auth', name: 'Auth' },
  { path: '/forgot-password', name: 'Forgot Password' },
  // Authenticated routes require login - test after auth flow
];

const ADMIN_ROUTES = [
  { path: '/admin/login', name: 'Admin Login' },
  // Authenticated admin routes require login
];

// Screenshot directory
const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'responsive');

// Ensure screenshot directory exists
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

/**
 * Check if page has horizontal scroll
 */
async function hasHorizontalScroll(page: Page): Promise<boolean> {
  return await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
}

/**
 * Find elements wider than viewport (excluding allowed scroll containers)
 */
async function findElementsWiderThanViewport(page: Page): Promise<string[]> {
  return await page.evaluate(() => {
    const viewportWidth = window.innerWidth;
    const wideElements: string[] = [];
    
    // Allowed scroll containers (tables, code blocks, etc.)
    const allowedScrollSelectors = [
      '[class*="overflow-x"]',
      '[class*="scroll"]',
      'table',
      'pre',
      'code',
      '[role="table"]',
    ];
    
    function isInScrollContainer(element: Element): boolean {
      let parent = element.parentElement;
      while (parent) {
        const styles = window.getComputedStyle(parent);
        if (styles.overflowX === 'auto' || styles.overflowX === 'scroll') {
          return true;
        }
        parent = parent.parentElement;
      }
      return false;
    }
    
    const allElements = document.querySelectorAll('*');
    allElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > viewportWidth && !isInScrollContainer(el)) {
        const tag = el.tagName.toLowerCase();
        const id = el.id ? `#${el.id}` : '';
        const classes = el.className ? `.${String(el.className).split(' ').join('.')}` : '';
        wideElements.push(`${tag}${id}${classes} (${Math.round(rect.width)}px)`);
      }
    });
    
    return wideElements;
  });
}

/**
 * Check touch target sizes on phone widths
 */
async function checkTouchTargets(page: Page): Promise<{ failing: string[], total: number }> {
  return await page.evaluate(() => {
    const MIN_SIZE = 44;
    const failingTargets: string[] = [];
    
    const interactiveSelectors = [
      'button',
      'a[href]',
      'input',
      'select',
      'textarea',
      '[role="button"]',
      '[role="link"]',
      '[role="tab"]',
      '[onclick]',
    ];
    
    const elements = document.querySelectorAll(interactiveSelectors.join(','));
    
    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      
      // Skip hidden elements (display:none, visibility:hidden, or 0×0 size)
      const styles = window.getComputedStyle(el);
      if (styles.display === 'none' || styles.visibility === 'hidden' || (rect.width === 0 && rect.height === 0)) {
        return;
      }
      
      if (rect.width < MIN_SIZE || rect.height < MIN_SIZE) {
        const tag = el.tagName.toLowerCase();
        const text = (el as HTMLElement).innerText?.slice(0, 30) || '';
        const id = el.id ? `#${el.id}` : '';
        failingTargets.push(
          `${tag}${id} "${text}" (${Math.round(rect.width)}×${Math.round(rect.height)}px)`
        );
      }
    });
    
    return { failing: failingTargets, total: elements.length };
  });
}

/**
 * Check for console errors
 */
async function getConsoleErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  return errors;
}

/**
 * Take screenshot at breakpoint
 */
async function takeBreakpointScreenshot(
  page: Page,
  routeName: string,
  breakpointName: string
): Promise<void> {
  const filename = `${routeName.replace(/[^a-z0-9]/gi, '-')}-${breakpointName}.png`;
  const filepath = path.join(SCREENSHOT_DIR, filename);
  await page.screenshot({ path: filepath, fullPage: true });
}

// Test suite
test.describe('Responsive Design', () => {
  test.describe('Public Player Routes', () => {
    for (const route of PLAYER_ROUTES) {
      test.describe(route.name, () => {
        for (const [key, viewport] of Object.entries(BREAKPOINTS)) {
          test(`${viewport.name} - No horizontal scroll`, async ({ page }) => {
            await page.setViewportSize(viewport);
            await page.goto(route.path);
            await page.waitForLoadState('networkidle');
            
            // Take screenshot
            await takeBreakpointScreenshot(page, route.name, viewport.name);
            
            // Check horizontal scroll
            const hasScroll = await hasHorizontalScroll(page);
            expect(hasScroll, `Page should not have horizontal scroll at ${viewport.name}`).toBe(false);
            
            // Find wide elements
            const wideElements = await findElementsWiderThanViewport(page);
            expect(
              wideElements,
              `Elements wider than viewport at ${viewport.name}:\n${wideElements.join('\n')}`
            ).toHaveLength(0);
          });
          
          if (TOUCH_WIDTHS.includes(viewport.width)) {
            test(`${viewport.name} - Touch targets 44×44px minimum`, async ({ page }) => {
              await page.setViewportSize(viewport);
              await page.goto(route.path);
              await page.waitForLoadState('networkidle');
              
              const result = await checkTouchTargets(page);
              expect(
                result.failing,
                `Touch targets below 44×44px at ${viewport.name} (checked ${result.total} targets):\n${result.failing.join('\n')}`
              ).toHaveLength(0);
            });
          }
        }
      });
    }
  });
  
  test.describe('Public Admin Routes', () => {
    for (const route of ADMIN_ROUTES) {
      test.describe(route.name, () => {
        for (const [key, viewport] of Object.entries(BREAKPOINTS)) {
          test(`${viewport.name} - No horizontal scroll`, async ({ page }) => {
            await page.setViewportSize(viewport);
            await page.goto(route.path);
            await page.waitForLoadState('networkidle');
            
            // Take screenshot
            await takeBreakpointScreenshot(page, route.name, viewport.name);
            
            // Check horizontal scroll
            const hasScroll = await hasHorizontalScroll(page);
            expect(hasScroll, `Page should not have horizontal scroll at ${viewport.name}`).toBe(false);
            
            // Find wide elements
            const wideElements = await findElementsWiderThanViewport(page);
            expect(
              wideElements,
              `Elements wider than viewport at ${viewport.name}:\n${wideElements.join('\n')}`
            ).toHaveLength(0);
          });
          
          if (TOUCH_WIDTHS.includes(viewport.width)) {
            test(`${viewport.name} - Touch targets 44×44px minimum`, async ({ page }) => {
              await page.setViewportSize(viewport);
              await page.goto(route.path);
              await page.waitForLoadState('networkidle');
              
              const result = await checkTouchTargets(page);
              expect(
                result.failing,
                `Touch targets below 44×44px at ${viewport.name} (checked ${result.total} targets):\n${result.failing.join('\n')}`
              ).toHaveLength(0);
            });
          }
        }
      });
    }
  });
  
  test.describe('Modal Responsive Behavior', () => {
    test('Modals become bottom sheets on phone widths', async ({ page }) => {
      // This test will be expanded once we identify specific modal triggers
      // For now, it's a placeholder
      test.skip();
    });
  });
  
  test.describe('Admin Sidebar Responsive Behavior', () => {
    test('Sidebar becomes drawer below 1024px', async ({ page }) => {
      // This test will be expanded once we have admin auth flow
      test.skip();
    });
  });
  
  test.describe('Table Responsive Behavior', () => {
    test('Tables scroll horizontally with sticky first column below 768px', async ({ page }) => {
      // This test will be expanded once we have table routes accessible
      test.skip();
    });
  });
});

test.describe('Component Library Responsive', () => {
  // These tests will verify shared components in isolation
  // Will be added as we create a component gallery or storybook
  test.skip('Shared components', () => {});
});
