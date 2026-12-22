/**
 * Screenshot script for "Checkout still open" 409 dialog state
 * Takes screenshots at 390px and 1440px widths
 */

import { chromium, type Browser, type Page } from "@playwright/test";
import * as fs from "fs";
import * as path from "path";

const SCREENSHOTS_DIR = path.join(process.cwd(), "screenshots");

async function takeScreenshots() {
  if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  }

  const browser: Browser = await chromium.launch({ headless: true });

  try {
    // 390px mobile screenshot
    console.log("Taking 390px screenshot...");
    const mobilePage: Page = await browser.newPage();
    await mobilePage.setViewportSize({ width: 390, height: 844 });
    
    // Set mock HTML content for the dialog state
    await mobilePage.setContent(`
      <!DOCTYPE html>
      <html lang="en" class="dark">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Checkout Still Open - 409 State</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          :root {
            --color-brand: #ef4444;
            --color-brand-hover: #dc2626;
          }
          .dark {
            --background: 0 0% 10%;
            --foreground: 0 0% 98%;
            --card: 0 0% 12%;
            --border: 0 0% 20%;
            --muted-foreground: 0 0% 60%;
          }
          body {
            background-color: hsl(var(--background));
            color: hsl(var(--foreground));
          }
        </style>
      </head>
      <body class="bg-[#1a1a1a] text-white p-4">
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-black/50"></div>
        
        <!-- Dialog -->
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="relative bg-[#1f1f1f] border border-[#333] rounded-lg shadow-lg w-full max-w-md">
            <!-- Header -->
            <div class="flex items-center justify-between p-4 border-b border-[#333]">
              <h2 class="text-lg font-bold">Checkout still open</h2>
              <button class="text-gray-400 hover:text-white transition-colors" aria-label="Close">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <!-- Body -->
            <div class="p-4">
              <p class="text-sm text-gray-400">You started a checkout for the Daily plan at 15:30 that has not been paid. Finish it, or start a new one in about 10 minutes.</p>
            </div>

            <!-- Footer -->
            <div class="flex items-center justify-end gap-2 p-4 border-t border-[#333]">
              <button class="px-4 py-2 rounded-md text-sm font-medium bg-gradient-to-r from-red-600 to-red-500 text-white hover:from-red-700 hover:to-red-600 transition-colors">
                Check status
              </button>
              <button class="px-4 py-2 rounded-md text-sm font-medium border border-[#333] bg-transparent text-gray-400 opacity-60 cursor-not-allowed" disabled>
                Available in about 8 min
              </button>
            </div>
          </div>
        </div>
      </body>
      </html>
    `);

    await mobilePage.screenshot({
      path: path.join(SCREENSHOTS_DIR, "409-checkout-still-open-390px.png"),
      fullPage: false,
    });
    console.log("✓ Saved 390px screenshot");
    await mobilePage.close();

    // 1440px desktop screenshot
    console.log("Taking 1440px screenshot...");
    const desktopPage: Page = await browser.newPage();
    await desktopPage.setViewportSize({ width: 1440, height: 900 });
    
    await desktopPage.setContent(`
      <!DOCTYPE html>
      <html lang="en" class="dark">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Checkout Still Open - 409 State</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          :root {
            --color-brand: #ef4444;
            --color-brand-hover: #dc2626;
          }
          .dark {
            --background: 0 0% 10%;
            --foreground: 0 0% 98%;
            --card: 0 0% 12%;
            --border: 0 0% 20%;
            --muted-foreground: 0 0% 60%;
          }
          body {
            background-color: hsl(var(--background));
            color: hsl(var(--foreground));
          }
        </style>
      </head>
      <body class="bg-[#1a1a1a] text-white p-4">
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-black/50"></div>
        
        <!-- Dialog -->
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="relative bg-[#1f1f1f] border border-[#333] rounded-lg shadow-lg w-full max-w-md">
            <!-- Header -->
            <div class="flex items-center justify-between p-4 border-b border-[#333]">
              <h2 class="text-lg font-bold">Checkout still open</h2>
              <button class="text-gray-400 hover:text-white transition-colors" aria-label="Close">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <!-- Body -->
            <div class="p-4">
              <p class="text-sm text-gray-400">You started a checkout for the Daily plan at 15:30 that has not been paid. Finish it, or start a new one in about 10 minutes.</p>
            </div>

            <!-- Footer -->
            <div class="flex items-center justify-end gap-2 p-4 border-t border-[#333]">
              <button class="px-4 py-2 rounded-md text-sm font-medium bg-gradient-to-r from-red-600 to-red-500 text-white hover:from-red-700 hover:to-red-600 transition-colors">
                Check status
              </button>
              <button class="px-4 py-2 rounded-md text-sm font-medium border border-[#333] bg-transparent text-gray-400 opacity-60 cursor-not-allowed" disabled>
                Available in about 8 min
              </button>
            </div>
          </div>
        </div>
      </body>
      </html>
    `);

    await desktopPage.screenshot({
      path: path.join(SCREENSHOTS_DIR, "409-checkout-still-open-1440px.png"),
      fullPage: false,
    });
    console.log("✓ Saved 1440px screenshot");
    await desktopPage.close();

    console.log("\n✓ Screenshots saved to:", SCREENSHOTS_DIR);
  } finally {
    await browser.close();
  }
}

takeScreenshots().catch((error) => {
  console.error("Screenshot error:", error);
  process.exit(1);
});
