/**
 * Unit tests for Money Report utility functions
 */

import { describe, it, expect } from "vitest";
import {
  lagosToUTC,
  formatMoney,
  formatPercentage,
  getProductLabel,
  getSourceLabel,
  getOriginLabel,
} from "./money-report-utils";

describe("lagosToUTC", () => {
  it("converts date-only string to start of day UTC", () => {
    // Nov 1, 2026 00:00:00 Lagos = Oct 31, 2026 23:00:00 UTC (Lagos is UTC+1)
    const result = lagosToUTC("2026-11-01", false);
    expect(result).toBe("2026-10-31T23:00:00.000Z");
  });

  it("converts date-only string to end of day UTC", () => {
    // Nov 1, 2026 23:59:59.999 Lagos = Nov 1, 2026 22:59:59.999 UTC
    const result = lagosToUTC("2026-11-01", true);
    expect(result).toBe("2026-11-01T22:59:59.999Z");
  });

  it("converts datetime string with hours and minutes", () => {
    // Nov 1, 2026 14:30:00 Lagos = Nov 1, 2026 13:30:00 UTC
    const result = lagosToUTC("2026-11-01T14:30", false);
    expect(result).toBe("2026-11-01T13:30:00.000Z");
  });

  it("converts datetime string with full timestamp", () => {
    // Nov 1, 2026 14:30:45 Lagos = Nov 1, 2026 13:30:45 UTC
    const result = lagosToUTC("2026-11-01T14:30:45", false);
    expect(result).toBe("2026-11-01T13:30:45.000Z");
  });

  it("handles midnight correctly", () => {
    // Nov 1, 2026 00:00:00 Lagos = Oct 31, 2026 23:00:00 UTC
    const result = lagosToUTC("2026-11-01T00:00:00", false);
    expect(result).toBe("2026-10-31T23:00:00.000Z");
  });

  it("handles end of month correctly", () => {
    // Nov 30, 2026 23:59:59.999 Lagos = Nov 30, 2026 22:59:59.999 UTC
    const result = lagosToUTC("2026-11-30", true);
    expect(result).toBe("2026-11-30T22:59:59.999Z");
  });

  it("handles January 1st midnight", () => {
    // Jan 1, 2026 00:00:00 Lagos = Dec 31, 2025 23:00:00 UTC
    const result = lagosToUTC("2026-01-01T00:00:00", false);
    expect(result).toBe("2025-12-31T23:00:00.000Z");
  });

  it("handles December 31st end of day", () => {
    // Dec 31, 2026 23:59:59.999 Lagos = Dec 31, 2026 22:59:59.999 UTC
    const result = lagosToUTC("2026-12-31", true);
    expect(result).toBe("2026-12-31T22:59:59.999Z");
  });
});

describe("formatMoney", () => {
  it("formats positive amounts with 2 decimals and thousands separator", () => {
    expect(formatMoney(3000)).toBe("₦3,000.00");
  });

  it("formats amounts with cents", () => {
    expect(formatMoney(3000.50)).toBe("₦3,000.50");
  });

  it("formats zero", () => {
    expect(formatMoney(0)).toBe("₦0.00");
  });

  it("formats large numbers", () => {
    expect(formatMoney(1234567.89)).toBe("₦1,234,567.89");
  });

  it("returns em dash for null", () => {
    expect(formatMoney(null)).toBe("—");
  });

  it("returns em dash for undefined", () => {
    expect(formatMoney(undefined)).toBe("—");
  });

  it("always shows 2 decimal places", () => {
    expect(formatMoney(100)).toBe("₦100.00");
    expect(formatMoney(100.1)).toBe("₦100.10");
    expect(formatMoney(100.99)).toBe("₦100.99");
  });
});

describe("formatPercentage", () => {
  it("formats percentage with 1 decimal place", () => {
    expect(formatPercentage(70.3)).toBe("70.3%");
  });

  it("formats whole numbers with .0", () => {
    expect(formatPercentage(100)).toBe("100.0%");
  });

  it("formats zero", () => {
    expect(formatPercentage(0)).toBe("0.0%");
  });

  it("rounds to 1 decimal place", () => {
    expect(formatPercentage(70.36)).toBe("70.4%");
    expect(formatPercentage(70.34)).toBe("70.3%");
  });

  it("returns em dash for null", () => {
    expect(formatPercentage(null)).toBe("—");
  });

  it("returns em dash for undefined", () => {
    expect(formatPercentage(undefined)).toBe("—");
  });

  it("returns em dash for NaN", () => {
    expect(formatPercentage(NaN)).toBe("—");
  });

  it("handles very small percentages", () => {
    expect(formatPercentage(0.1)).toBe("0.1%");
  });

  it("handles large percentages", () => {
    expect(formatPercentage(999.9)).toBe("999.9%");
  });
});

describe("getProductLabel", () => {
  it("maps SUBSCRIPTIONS to Subscriptions", () => {
    expect(getProductLabel("SUBSCRIPTIONS")).toBe("Subscriptions");
  });

  it("maps TOKEN_TOPUPS to Token top-ups", () => {
    expect(getProductLabel("TOKEN_TOPUPS")).toBe("Token top-ups");
  });

  it("maps OTHER to Other", () => {
    expect(getProductLabel("OTHER")).toBe("Other");
  });

  it("returns unknown values as-is", () => {
    expect(getProductLabel("UNKNOWN_PRODUCT")).toBe("UNKNOWN_PRODUCT");
  });
});

describe("getSourceLabel", () => {
  it("maps WEB to Web", () => {
    expect(getSourceLabel("WEB")).toBe("Web");
  });

  it("maps AIRTIME to Airtime", () => {
    expect(getSourceLabel("AIRTIME")).toBe("Airtime");
  });

  it("maps USSD to USSD", () => {
    expect(getSourceLabel("USSD")).toBe("USSD");
  });

  it("returns unknown values as-is", () => {
    expect(getSourceLabel("UNKNOWN_SOURCE")).toBe("UNKNOWN_SOURCE");
  });
});

describe("getOriginLabel", () => {
  it("maps WEB to Web app", () => {
    expect(getOriginLabel("WEB")).toBe("Web app");
  });

  it("maps MOBILE to Mobile app", () => {
    expect(getOriginLabel("MOBILE")).toBe("Mobile app");
  });

  it("maps UNKNOWN to Unknown", () => {
    expect(getOriginLabel("UNKNOWN")).toBe("Unknown");
  });

  it("returns unknown values as-is", () => {
    expect(getOriginLabel("UNKNOWN_ORIGIN")).toBe("UNKNOWN_ORIGIN");
  });
});
