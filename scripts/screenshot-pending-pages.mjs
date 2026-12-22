/**
 * Screenshot script for dashboard and store with active daily + 0 tokens + pending
 */

import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCREENSHOTS_DIR = path.join(__dirname, "..", "screenshots");

async function takeScreenshots() {
  if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });

  try {
    // Dashboard at 1440px
    console.log("Taking dashboard screenshot at 1440px...");
    const dashboardPage = await browser.newPage();
    await dashboardPage.setViewportSize({ width: 1440, height: 900 });
    await dashboardPage.goto(`file://${path.join(SCREENSHOTS_DIR, "dashboard-active-daily-0-tokens-pending.html")}`);
    await dashboardPage.waitForTimeout(500);
    await dashboardPage.screenshot({
      path: path.join(SCREENSHOTS_DIR, "dashboard-pending-1440px.png"),
      fullPage: true,
    });
    console.log("✓ Saved dashboard screenshot");
    await dashboardPage.close();

    // Store page at 1440px
    console.log("Taking store page screenshot at 1440px...");
    const storePage = await browser.newPage();
    await storePage.setViewportSize({ width: 1440, height: 900 });
    await storePage.goto(`file://${path.join(SCREENSHOTS_DIR, "store-active-daily-0-tokens-pending.html")}`);
    await storePage.waitForTimeout(500);
    await storePage.screenshot({
      path: path.join(SCREENSHOTS_DIR, "store-pending-1440px.png"),
      fullPage: true,
    });
    console.log("✓ Saved store page screenshot");
    await storePage.close();

    console.log("\n✓ All screenshots saved to:", SCREENSHOTS_DIR);
  } finally {
    await browser.close();
  }
}

takeScreenshots().catch((error) => {
  console.error("Screenshot error:", error);
  process.exit(1);
});
