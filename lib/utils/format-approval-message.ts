/**
 * Format approval result messages
 * 
 * Cleans backend resultSummary generically:
 * - Replace any CamelCase type name with its singular label (RaffleDraw→Draw, SubscriptionPackage→Package)
 * - Remove id=<uuid> tokens and standalone UUIDs
 * - Humanize "1 winner(s)" → "1 winner", "N winners"
 * - Format ISO dates → "3 Dec 2026"
 */

import { getResourceTypeInfo, cleanLabel } from './resource-type-mapper';
import { formatApprovalDate } from './format-approval-dates';

/**
 * Format approval message for display
 * 
 * Examples:
 * - "Created RaffleDraw NW-202612-0013 id=1c0d920f-... (Games Test1, 1 winner(s), draw date 2026-12-03)"
 *   → "Created Draw NW-202612-0013: Games Test1, 1 winner, draw date 3 Dec 2026."
 * - "Updated SubscriptionPackage id=cb5c... name='Premium'"
 *   → "Updated Package: name='Premium'"
 */
export function formatApprovalMessage(message: string): string {
  if (!message) return message;
  
  let formatted = message;
  
  // 1. Replace known resource type names with their singular labels
  // Match CamelCase words that could be resource types
  const knownTypes = [
    'RaffleDraw',
    'RaffleWinner',
    'SubscriptionPackage',
    'TriviaQuestion',
    'TriviaCategory',
    'TriviaStage',
    'TriviaPrize',
    'LeaderboardPrize',
    'TokenExchangeRate',
    'GameSettings',
    'PaymentCallbackSetting',
    'NotificationSend',
    'NotificationBroadcast',
    'ClientSync',
    'ReferralSetting',
  ];
  
  knownTypes.forEach(type => {
    const info = getResourceTypeInfo(type);
    // Replace with word boundaries to avoid partial matches
    const regex = new RegExp(`\\b${type}\\b`, 'g');
    formatted = formatted.replace(regex, info.singular);
  });
  
  // 2. Remove id=<uuid> tokens
  formatted = formatted.replace(/\s*\bid=[a-f0-9-]+\b/gi, '');
  
  // 3. Remove standalone UUIDs (long hex strings with dashes)
  formatted = formatted.replace(/\b[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\b/gi, '');
  
  // 4. Humanize winner counts
  // "1 winner(s)" → "1 winner"
  formatted = formatted.replace(/\b1\s+winners?\(s\)/gi, '1 winner');
  
  // "N winner(s)" → "N winners" (N > 1)
  formatted = formatted.replace(/\b(\d+)\s+winners?\(s\)/gi, (match, num) => {
    const n = parseInt(num, 10);
    return n === 1 ? '1 winner' : `${n} winners`;
  });
  
  // 5. Format ISO dates → "3 Dec 2026"
  // Match dates like 2026-12-03 or 2026-12-03T00:00:00Z
  formatted = formatted.replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T[\d:]+(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?)?\b/g, (match, year, month, day) => {
    try {
      const date = new Date(`${year}-${month}-${day}`);
      return formatApprovalDate(date.toISOString());
    } catch {
      return match;
    }
  });
  
  // 6. Clean up extra spaces and punctuation
  formatted = formatted.replace(/\s{2,}/g, ' ').trim();
  
  // Replace " (" with ": " for better readability (optional cleanup)
  formatted = formatted.replace(/\s+\(/g, ': ');
  formatted = formatted.replace(/\)$/, ''); // Remove trailing parenthesis if present
  
  return formatted;
}
