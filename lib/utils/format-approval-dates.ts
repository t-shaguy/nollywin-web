/**
 * Date formatting for approval cards and messages
 * 
 * Format: "20 Nov 2026" or "20 Nov 2026, 14:30" for datetime
 */

/**
 * Format date as "20 Nov 2026"
 */
export function formatApprovalDate(dateStr: string): string {
  if (!dateStr) return '';
  
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Africa/Lagos',
    }).format(date);
  } catch {
    return dateStr;
  }
}

/**
 * Format datetime as "20 Nov 2026, 14:30"
 */
export function formatApprovalDateTime(dateStr: string): string {
  if (!dateStr) return '';
  
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Lagos',
    }).format(date);
  } catch {
    return dateStr;
  }
}

/**
 * Format short date for card preview: "13 Nov"
 */
export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Africa/Lagos',
    }).format(date);
  } catch {
    return dateStr;
  }
}
