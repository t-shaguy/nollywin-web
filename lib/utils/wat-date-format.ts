/**
 * West Africa Time (WAT) Date Formatting
 * WAT is UTC+1
 */

/**
 * Format date in WAT timezone
 * Example: "10 Dec 2026, 2:14 PM"
 */
export function formatDateWAT(isoDate: string): string {
  const date = new Date(isoDate);
  
  // Format in WAT (Africa/Lagos timezone)
  const options: Intl.DateTimeFormatOptions = {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  };
  
  const formatter = new Intl.DateTimeFormat("en-US", options);
  const formatted = formatter.format(date);
  
  // Convert "Dec 10, 2026, 2:14 PM" to "10 Dec 2026, 2:14 PM"
  const parts = formatted.split(", ");
  if (parts.length === 3) {
    const [monthDay, year, time] = parts;
    const [month, day] = monthDay.split(" ");
    return `${day} ${month} ${year}, ${time}`;
  }
  
  return formatted;
}
