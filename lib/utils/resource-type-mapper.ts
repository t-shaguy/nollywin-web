/**
 * Resource Type Icon Mapper
 * 
 * Maps backend resourceType values to:
 * - Display labels (singular and plural, user-facing)
 * - Lucide icons
 * - Color themes
 * 
 * Covers all 15 known types from the backend API.
 */

import { 
  Ticket, 
  Trophy, 
  Gift, 
  Users, 
  Bell, 
  Settings, 
  FileText,
  CreditCard,
  Package,
  Sparkles,
  HelpCircle,
  Tags,
  Layers,
  Megaphone,
  RefreshCw,
  type LucideIcon
} from "lucide-react";

export interface ResourceTypeInfo {
  singular: string; // For cards: "Draw", "Package"
  plural: string;   // For filters: "Draws", "Packages"
  icon: LucideIcon;
  colorClass: string; // Tailwind bg color for icon square
  iconColorClass: string; // Icon color
}

/**
 * Explicit mapping for all 15 known resource types
 */
const RESOURCE_TYPE_MAP: Record<string, ResourceTypeInfo> = {
  RaffleDraw: {
    singular: 'Draw',
    plural: 'Draws',
    icon: Ticket,
    colorClass: 'bg-primary/15',
    iconColorClass: 'text-primary-foreground',
  },
  RaffleWinner: {
    singular: 'Draw winner',
    plural: 'Draw winners',
    icon: Trophy,
    colorClass: 'bg-amber-500/15',
    iconColorClass: 'text-amber-400',
  },
  SubscriptionPackage: {
    singular: 'Package',
    plural: 'Packages',
    icon: Package,
    colorClass: 'bg-blue-500/15',
    iconColorClass: 'text-blue-400',
  },
  TriviaQuestion: {
    singular: 'Question',
    plural: 'Questions',
    icon: HelpCircle,
    colorClass: 'bg-indigo-500/15',
    iconColorClass: 'text-indigo-400',
  },
  // Legacy types (removed from product, kept for old approval records)
  TriviaCategory: {
    singular: 'Trivia setting',
    plural: 'Trivia settings',
    icon: FileText,
    colorClass: 'bg-muted',
    iconColorClass: 'text-muted-foreground',
  },
  TriviaStage: {
    singular: 'Trivia setting',
    plural: 'Trivia settings',
    icon: FileText,
    colorClass: 'bg-muted',
    iconColorClass: 'text-muted-foreground',
  },
  // TriviaPrize: COMMENTED OUT (removed from product, might need later)
  // TriviaPrize: {
  //   singular: 'Trivia prize',
  //   plural: 'Trivia prizes',
  //   icon: Gift,
  //   colorClass: 'bg-pink-500/15',
  //   iconColorClass: 'text-pink-400',
  // },
  LeaderboardPrize: {
    singular: 'Leaderboard prize',
    plural: 'Leaderboard prizes',
    icon: Gift,
    colorClass: 'bg-rose-500/15',
    iconColorClass: 'text-rose-400',
  },
  TokenExchangeRate: {
    singular: 'Token exchange rate',
    plural: 'Token exchange rates',
    icon: CreditCard,
    colorClass: 'bg-emerald-500/15',
    iconColorClass: 'text-emerald-400',
  },
  GameSettings: {
    singular: 'Game settings',
    plural: 'Game settings',
    icon: Settings,
    colorClass: 'bg-slate-500/15',
    iconColorClass: 'text-slate-400',
  },
  PaymentCallbackSetting: {
    singular: 'Payment callback',
    plural: 'Payment callbacks',
    icon: Settings,
    colorClass: 'bg-teal-500/15',
    iconColorClass: 'text-teal-400',
  },
  NotificationSend: {
    singular: 'Notification',
    plural: 'Notifications',
    icon: Bell,
    colorClass: 'bg-sky-500/15',
    iconColorClass: 'text-sky-400',
  },
  NotificationBroadcast: {
    singular: 'Broadcast',
    plural: 'Broadcasts',
    icon: Megaphone,
    colorClass: 'bg-orange-500/15',
    iconColorClass: 'text-orange-400',
  },
  ClientSync: {
    singular: 'Client sync',
    plural: 'Client sync',
    icon: RefreshCw,
    colorClass: 'bg-cyan-500/15',
    iconColorClass: 'text-cyan-400',
  },
  ReferralSetting: {
    singular: 'Referral setting',
    plural: 'Referral settings',
    icon: Users,
    colorClass: 'bg-green-500/15',
    iconColorClass: 'text-green-400',
  },
};

/**
 * Map resourceType to display info
 */
export function getResourceTypeInfo(resourceType: string): ResourceTypeInfo {
  // Try exact match first
  if (RESOURCE_TYPE_MAP[resourceType]) {
    return RESOURCE_TYPE_MAP[resourceType];
  }
  
  // Fallback: generate from cleanLabel
  const cleaned = cleanLabel(resourceType);
  return {
    singular: cleaned,
    plural: cleaned, // Naive fallback
    icon: FileText,
    colorClass: 'bg-muted',
    iconColorClass: 'text-muted-foreground',
  };
}

/**
 * Clean label: remove "Raffle", title-case from camelCase, remove UUIDs
 * Examples:
 *   "RaffleDraw" → "Draw"
 *   "RaffleWinner" → "Draw Winner"
 *   "SubscriptionPackage" → "Subscription Package"
 *   "Created RaffleDraw id=abc..." → "Created Draw"
 */
export function cleanLabel(text: string): string {
  if (!text) return text;
  
  let cleaned = text;
  
  // Remove id=<uuid> tokens
  cleaned = cleaned.replace(/\s*\bid=[a-f0-9-]+\b/gi, '');
  
  // Remove standalone UUIDs (long hex strings with dashes)
  cleaned = cleaned.replace(/\b[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\b/gi, '');
  
  // Remove "Raffle" prefix (case-insensitive)
  cleaned = cleaned.replace(/\bRaffle/gi, '');
  
  // Insert space before capitals (camelCase → Title Case)
  cleaned = cleaned.replace(/([A-Z])/g, ' $1').trim();
  
  // Capitalize first letter
  cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  
  // Clean up multiple spaces
  cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();
  
  return cleaned;
}

/**
 * Get status pill info (icon, color, label)
 */
export interface StatusPillInfo {
  label: string;
  icon: LucideIcon;
  colorClass: string;
  textColorClass: string;
  iconColorClass: string;
}

export function getStatusPillInfo(status: string): StatusPillInfo {
  const s = status.toUpperCase();
  
  if (s === 'PENDING') {
    return {
      label: 'Pending',
      icon: require('lucide-react').Clock,
      colorClass: 'bg-amber-500/15',
      textColorClass: 'text-amber-700',
      iconColorClass: 'text-amber-600',
    };
  }
  
  if (s === 'APPROVED') {
    return {
      label: 'Approved',
      icon: require('lucide-react').CheckCircle,
      colorClass: 'bg-green-500/15',
      textColorClass: 'text-green-700',
      iconColorClass: 'text-green-600',
    };
  }
  
  if (s === 'REJECTED') {
    return {
      label: 'Rejected',
      icon: require('lucide-react').XCircle,
      colorClass: 'bg-red-500/15',
      textColorClass: 'text-red-700',
      iconColorClass: 'text-red-600',
    };
  }
  
  // Default
  return {
    label: status,
    icon: require('lucide-react').Circle,
    colorClass: 'bg-muted',
    textColorClass: 'text-muted-foreground',
    iconColorClass: 'text-muted-foreground',
  };
}
