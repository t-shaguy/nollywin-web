/**
 * Screenshot script for responsive dialog buttons
 * Takes screenshots at 320px, 390px, and 1440px widths
 */

import { chromium } from "playwright";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCREENSHOTS_DIR = path.join(__dirname, "..", "screenshots");
const HTML_FILE = path.join(SCREENSHOTS_DIR, "dialog-buttons-responsive.html");

async function takeScreenshots() {
  if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });

  try {
    // 320px mobile screenshot
    console.log("Taking 320px screenshot...");
    const page320 = await browser.newPage();
    await page320.setViewportSize({ width: 320, height: 568 });
    await page320.goto(`file://${HTML_FILE}`);
    await page320.waitForTimeout(500);
    await page320.screenshot({
      path: path.join(SCREENSHOTS_DIR, "dialog-responsive-320px.png"),
      fullPage: false,
    });
    console.log("✓ Saved 320px screenshot");
    await page320.close();

    // 390px mobile screenshot
    console.log("Taking 390px screenshot...");
    const page390 = await browser.newPage();
    await page390.setViewportSize({ width: 390, height: 844 });
    await page390.goto(`file://${HTML_FILE}`);
    await page390.waitForTimeout(500);
    await page390.screenshot({
      path: path.join(SCREENSHOTS_DIR, "dialog-responsive-390px.png"),
      fullPage: false,
    });
    console.log("✓ Saved 390px screenshot");
    await page390.close();

    // 1440px desktop screenshot
    console.log("Taking 1440px screenshot...");
    const page1440 = await browser.newPage();
    await page1440.setViewportSize({ width: 1440, height: 900 });
    await page1440.goto(`file://${HTML_FILE}`);
    await page1440.waitForTimeout(500);
    await page1440.screenshot({
      path: path.join(SCREENSHOTS_DIR, "dialog-responsive-1440px.png"),
      fullPage: false,
    });
    console.log("✓ Saved 1440px screenshot");
    await page1440.close();

    console.log("\n✓ All screenshots saved to:", SCREENSHOTS_DIR);
  } finally {
    await browser.close();
  }
}

takeScreenshots().catch((error) => {
  console.error("Screenshot error:", error);
  process.exit(1);
});
