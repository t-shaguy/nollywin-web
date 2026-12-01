/**
 * Resource Type Icon Mapper
 * 
 * Maps backend resourceType values to:
 * - Display labels (user-facing, no "Raffle")
 * - Lucide icons
 * - Color themes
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
  type LucideIcon
} from "lucide-react";

export interface ResourceTypeInfo {
  label: string;
  icon: LucideIcon;
  colorClass: string; // Tailwind bg color for icon square
  iconColorClass: string; // Icon color
}

/**
 * Map resourceType to display info
 * Handles: RaffleDraw, RaffleWinner, and other potential types
 */
export function getResourceTypeInfo(resourceType: string): ResourceTypeInfo {
  const type = resourceType.toLowerCase();
  
  // Draw-related
  if (type.includes('draw') || type.includes('raffle')) {
    return {
      label: type.includes('winner') ? 'Draw Winner' : 'Draw',
      icon: type.includes('winner') ? Trophy : Ticket,
      colorClass: type.includes('winner') ? 'bg-amber-500/15' : 'bg-primary/15',
      iconColorClass: type.includes('winner') ? 'text-amber-600' : 'text-primary',
    };
  }
  
  // Winner-related (not draw)
  if (type.includes('winner')) {
    return {
      label: 'Winner',
      icon: Trophy,
      colorClass: 'bg-amber-500/15',
      iconColorClass: 'text-amber-600',
    };
  }
  
  // Package-related
  if (type.includes('package') || type.includes('subscription')) {
    return {
      label: cleanLabel(resourceType),
      icon: Package,
      colorClass: 'bg-blue-500/15',
      iconColorClass: 'text-blue-600',
    };
  }
  
  // Notification-related
  if (type.includes('notification')) {
    return {
      label: cleanLabel(resourceType),
      icon: Bell,
      colorClass: 'bg-purple-500/15',
      iconColorClass: 'text-purple-600',
    };
  }
  
  // User-related
  if (type.includes('user')) {
    return {
      label: cleanLabel(resourceType),
      icon: Users,
      colorClass: 'bg-green-500/15',
      iconColorClass: 'text-green-600',
    };
  }
  
  // Payment-related
  if (type.includes('payment') || type.includes('transaction')) {
    return {
      label: cleanLabel(resourceType),
      icon: CreditCard,
      colorClass: 'bg-emerald-500/15',
      iconColorClass: 'text-emerald-600',
    };
  }
  
  // Prize-related
  if (type.includes('prize') || type.includes('reward')) {
    return {
      label: cleanLabel(resourceType),
      icon: Gift,
      colorClass: 'bg-pink-500/15',
      iconColorClass: 'text-pink-600',
    };
  }
  
  // Trivia/Game-related
  if (type.includes('trivia') || type.includes('game') || type.includes('question')) {
    return {
      label: cleanLabel(resourceType),
      icon: Sparkles,
      colorClass: 'bg-indigo-500/15',
      iconColorClass: 'text-indigo-600',
    };
  }
  
  // Settings-related
  if (type.includes('setting') || type.includes('config')) {
    return {
      label: cleanLabel(resourceType),
      icon: Settings,
      colorClass: 'bg-gray-500/15',
      iconColorClass: 'text-gray-600',
    };
  }
  
  // Default fallback
  return {
    label: cleanLabel(resourceType),
    icon: FileText,
    colorClass: 'bg-muted',
    iconColorClass: 'text-muted-foreground',
  };
}

/**
 * Clean label: remove "Raffle", title-case from camelCase
 * Examples:
 *   "RaffleDraw" → "Draw"
 *   "RaffleWinner" → "Draw Winner"
 *   "SubscriptionPackage" → "Subscription Package"
 */
export function cleanLabel(text: string): string {
  if (!text) return text;
  
  // Remove "Raffle" prefix (case-insensitive)
  let cleaned = text.replace(/^raffle/i, '');
  
  // Insert space before capitals (camelCase → Title Case)
  cleaned = cleaned.replace(/([A-Z])/g, ' $1').trim();
  
  // Capitalize first letter
  cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  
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
