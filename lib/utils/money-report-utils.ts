/**
 * Utility functions for Money Received report
 */

const LAGOS_UTC_OFFSET_HOURS = 1; // Lagos is UTC+1 (WAT)

/**
 * Convert a Lagos local date/datetime string to UTC ISO timestamp with Z
 * 
 * Examples:
 * - "2026-11-01" (date only) → "2026-10-31T23:00:00.000Z" (start of Nov 1 Lagos = Oct 31 23:00 UTC)
 * - "2026-11-30" (date only, end of day) → "2026-11-30T22:59:59.999Z" (end of Nov 30 Lagos)
 * - "2026-11-01T14:30" → ISO timestamp for Nov 1 14:30 Lagos
 * 
 * @param lagosDateStr - Date string in Lagos time (YYYY-MM-DD or YYYY-MM-DDTHH:mm)
 * @param isEndOfDay - If true and input is date-only, returns 23:59:59.999 instead of 00:00:00
 */
export function lagosToUTC(lagosDateStr: string, isEndOfDay = false): string {
  // Check if it's a date-only format (YYYY-MM-DD)
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(lagosDateStr);
  
  let localDateTime: string;
  if (isDateOnly) {
    // Add time component: 00:00:00 for start of day, 23:59:59.999 for end of day
    localDateTime = isEndOfDay
      ? `${lagosDateStr}T23:59:59.999`
      : `${lagosDateStr}T00:00:00.000`;
  } else {
    // Already has time component, add seconds and ms if missing
    if (!lagosDateStr.includes(":")) {
      localDateTime = `${lagosDateStr}T00:00:00.000`;
    } else if (lagosDateStr.length === 16) {
      // YYYY-MM-DDTHH:mm
      localDateTime = `${lagosDateStr}:00.000`;
    } else if (lagosDateStr.length === 19) {
      // YYYY-MM-DDTHH:mm:ss
      localDateTime = `${lagosDateStr}.000`;
    } else {
      localDateTime = lagosDateStr;
    }
  }
  
  // Parse as if it were UTC, then subtract the Lagos offset to get the actual UTC time
  const date = new Date(localDateTime + "Z");
  const utcTime = date.getTime() - (LAGOS_UTC_OFFSET_HOURS * 60 * 60 * 1000);
  
  return new Date(utcTime).toISOString();
}

/**
 * Format money amount with Naira symbol and 2 decimals
 * null/undefined shows "—"
 * 
 * @param amount - Amount in Naira (can be null)
 * @returns Formatted string like "₦3,000.00" or "—"
 */
export function formatMoney(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) {
    return "—";
  }
  
  return `₦${amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Format percentage with 1 decimal place
 * null/undefined shows "—", never NaN or 0%
 * 
 * @param percentage - Percentage as number (70.3 means 70.3%)
 * @returns Formatted string like "70.3%" or "—"
 */
export function formatPercentage(percentage: number | null | undefined): string {
  if (percentage === null || percentage === undefined) {
    return "—";
  }
  
  // Handle edge cases
  if (Number.isNaN(percentage)) {
    return "—";
  }
  
  return `${percentage.toFixed(1)}%`;
}

/**
 * Map product enum to display label
 */
export function getProductLabel(product: string): string {
  const labels: Record<string, string> = {
    SUBSCRIPTIONS: "Subscriptions",
    TOKEN_TOPUPS: "Token top-ups",
    OTHER: "Other",
  };
  return labels[product] || product;
}

/**
 * Map source enum to display label
 */
export function getSourceLabel(source: string): string {
  const labels: Record<string, string> = {
    WEB: "Web",
    AIRTIME: "Airtime",
    USSD: "USSD",
  };
  return labels[source] || source;
}

/**
 * Map origin channel enum to display label
 */
export function getOriginLabel(origin: string): string {
  const labels: Record<string, string> = {
    WEB: "Web app",
    MOBILE: "Mobile app",
    UNKNOWN: "Unknown",
  };
  return labels[origin] || origin;
}

/**
 * Get date presets for Lagos timezone
 * Returns { from, to } as UTC ISO timestamps with Z
 */
export function getMoneyReportPresets(): {
  today: { from: string; to: string };
  last7Days: { from: string; to: string };
  thisMonth: { from: string; to: string };
} {
  // Get current time in Lagos (UTC+1)
  const now = new Date();
  const lagosNow = new Date(now.getTime() + (LAGOS_UTC_OFFSET_HOURS * 60 * 60 * 1000));
  
  // Format as YYYY-MM-DD in Lagos time
  const lagosToday = lagosNow.toISOString().split("T")[0];
  
  // Today: start of today Lagos to end of today Lagos
  const today = {
    from: lagosToUTC(lagosToday, false),
    to: lagosToUTC(lagosToday, true),
  };
  
  // Last 7 days: 7 days ago to today (inclusive)
  const sevenDaysAgo = new Date(lagosNow);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6); // inclusive, so -6 not -7
  const lagosSevenDaysAgo = sevenDaysAgo.toISOString().split("T")[0];
  const last7Days = {
    from: lagosToUTC(lagosSevenDaysAgo, false),
    to: lagosToUTC(lagosToday, true),
  };
  
  // This month: 1st of current month to today
  const year = lagosNow.getUTCFullYear();
  const month = String(lagosNow.getUTCMonth() + 1).padStart(2, "0");
  const thisMonthStart = `${year}-${month}-01`;
  const thisMonth = {
    from: lagosToUTC(thisMonthStart, false),
    to: lagosToUTC(lagosToday, true),
  };
  
  return { today, last7Days, thisMonth };
}
