/**
 * Subscription Status Derivation Utilities
 * 
 * Derives subscription status when backend doesn't provide it directly
 */

export interface SubscriptionItem {
  status?: string;
  expiresAt?: string;
  [key: string]: unknown;
}

/**
 * Derive subscription status from recentSubscriptions array
 * Used when backend doesn't provide subscriptionStatus field
 * 
 * Rules:
 * - "Active": Has subscription with status="ACTIVE" AND expiresAt in future
 * - "Expired": Has subscriptions but none are active
 * - "None": No subscriptions at all
 */
export function deriveSubscriptionStatus(
  recentSubscriptions: unknown[] | undefined | null
): "Active" | "Expired" | "None" {
  if (!recentSubscriptions || recentSubscriptions.length === 0) {
    return "None";
  }

  const now = new Date();
  
  const hasActiveSubscription = (recentSubscriptions as SubscriptionItem[]).some(sub => {
    if (sub.status !== "ACTIVE") return false;
    if (!sub.expiresAt) return false;
    
    const expiresAt = new Date(sub.expiresAt);
    return expiresAt > now;
  });

  return hasActiveSubscription ? "Active" : "Expired";
}

/**
 * Get display status for a subscription card
 * Overrides status to "Expired" if expiresAt is in the past
 */
export function getDisplayStatus(
  status: string | undefined,
  expiresAt: string | undefined
): string {
  if (!status) return "Unknown";
  
  if (status === "ACTIVE" && expiresAt) {
    const expiresDate = new Date(expiresAt);
    const now = new Date();
    
    if (expiresDate < now) {
      return "Expired";
    }
  }
  
  return status;
}
