/**
 * Format approval result messages
 * 
 * Cleans backend resultSummary:
 * - Replace "RaffleDraw"/"raffle" with "Draw" (preserve casing)
 * - Remove id=<uuid> tokens
 * - Humanize "1 winner(s)" → "1 winner", "N winners"
 * - Format ISO dates → "3 Dec 2026"
 */

import { cleanLabel } from './resource-type-mapper';
import { formatApprovalDate } from './format-approval-dates';

/**
 * Format approval message for display
 * 
 * Example:
 * Input:  "Created RaffleDraw NW-202612-0013 id=1c0d920f-... (Games Test1, 1 winner(s), draw date 2026-12-03)"
 * Output: "Created Draw NW-202612-0013: Games Test1, 1 winner, draw date 3 Dec 2026."
 */
export function formatApprovalMessage(message: string): string {
  if (!message) return message;
  
  let formatted = message;
  
  // 1. Replace "RaffleDraw" with "Draw" (case-insensitive but preserve original casing style)
  formatted = formatted.replace(/\bRaffleDraw\b/g, 'Draw');
  formatted = formatted.replace(/\braffleDraw\b/g, 'draw');
  formatted = formatted.replace(/\bRAFFLEDRAW\b/g, 'DRAW');
  
  // Replace "raffle" with "draw" (standalone word)
  formatted = formatted.replace(/\braffle\b/gi, (match) => {
    // Preserve casing
    if (match === 'Raffle') return 'Draw';
    if (match === 'RAFFLE') return 'DRAW';
    return 'draw';
  });
  
  // Similarly for RaffleWinner → Draw Winner
  formatted = formatted.replace(/\bRaffleWinner\b/g, 'Draw Winner');
  formatted = formatted.replace(/\braffleWinner\b/g, 'draw winner');
  
  // 2. Remove id=<uuid> tokens
  formatted = formatted.replace(/\s*\bid=[a-f0-9-]+\b/gi, '');
  
  // 3. Humanize winner counts
  // "1 winner(s)" → "1 winner"
  formatted = formatted.replace(/\b1\s+winners?\(s\)/gi, '1 winner');
  
  // "N winner(s)" → "N winners" (N > 1)
  formatted = formatted.replace(/\b(\d+)\s+winners?\(s\)/gi, (match, num) => {
    const n = parseInt(num, 10);
    return n === 1 ? '1 winner' : `${n} winners`;
  });
  
  // 4. Format ISO dates → "3 Dec 2026"
  // Match dates like 2026-12-03 or 2026-12-03T00:00:00Z
  formatted = formatted.replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T[\d:]+(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?)?\b/g, (match, year, month, day) => {
    try {
      const date = new Date(`${year}-${month}-${day}`);
      return formatApprovalDate(date.toISOString());
    } catch {
      return match;
    }
  });
  
  // 5. Clean up extra spaces
  formatted = formatted.replace(/\s{2,}/g, ' ').trim();
  
  return formatted;
}
