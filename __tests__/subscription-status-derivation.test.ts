/**
 * Subscription Status Derivation Tests
 * Tests the logic for deriving subscription status from recentSubscriptions array
 */

import { describe, it, expect } from "vitest";
import { deriveSubscriptionStatus, getDisplayStatus } from "@/lib/utils/subscription-status";

describe("deriveSubscriptionStatus", () => {
  it("returns 'None' when recentSubscriptions is undefined", () => {
    expect(deriveSubscriptionStatus(undefined)).toBe("None");
  });

  it("returns 'None' when recentSubscriptions is null", () => {
    expect(deriveSubscriptionStatus(null)).toBe("None");
  });

  it("returns 'None' when recentSubscriptions is empty array", () => {
    expect(deriveSubscriptionStatus([])).toBe("None");
  });

  it("returns 'Active' when has ACTIVE subscription with future expiry", () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10); // 10 days in future

    const subscriptions = [
      {
        status: "ACTIVE",
        expiresAt: futureDate.toISOString(),
      },
    ];

    expect(deriveSubscriptionStatus(subscriptions)).toBe("Active");
  });

  it("returns 'Expired' when ACTIVE subscription has past expiry", () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 10); // 10 days in past

    const subscriptions = [
      {
        status: "ACTIVE",
        expiresAt: pastDate.toISOString(),
      },
    ];

    expect(deriveSubscriptionStatus(subscriptions)).toBe("Expired");
  });

  it("returns 'Expired' when has only EXPIRED subscriptions", () => {
    const subscriptions = [
      {
        status: "EXPIRED",
        expiresAt: "2024-01-01T00:00:00Z",
      },
      {
        status: "EXPIRED",
        expiresAt: "2024-02-01T00:00:00Z",
      },
    ];

    expect(deriveSubscriptionStatus(subscriptions)).toBe("Expired");
  });

  it("returns 'Expired' when has only CANCELLED subscriptions", () => {
    const subscriptions = [
      {
        status: "CANCELLED",
        expiresAt: "2024-01-01T00:00:00Z",
      },
    ];

    expect(deriveSubscriptionStatus(subscriptions)).toBe("Expired");
  });

  it("returns 'Active' when has mix of subscriptions but one is ACTIVE with future expiry", () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);

    const subscriptions = [
      {
        status: "EXPIRED",
        expiresAt: "2024-01-01T00:00:00Z",
      },
      {
        status: "ACTIVE",
        expiresAt: futureDate.toISOString(),
      },
      {
        status: "CANCELLED",
        expiresAt: "2024-02-01T00:00:00Z",
      },
    ];

    expect(deriveSubscriptionStatus(subscriptions)).toBe("Active");
  });

  it("returns 'Expired' when ACTIVE subscription has no expiresAt field", () => {
    const subscriptions = [
      {
        status: "ACTIVE",
        // No expiresAt field
      },
    ];

    expect(deriveSubscriptionStatus(subscriptions)).toBe("Expired");
  });

  it("handles subscriptions with extra fields gracefully", () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);

    const subscriptions = [
      {
        id: "sub_123",
        packageId: "pkg_456",
        packageName: "Monthly Plan",
        status: "ACTIVE",
        expiresAt: futureDate.toISOString(),
        startsAt: new Date().toISOString(),
        tokensGranted: 100,
        tokensUsed: 25,
      },
    ];

    expect(deriveSubscriptionStatus(subscriptions)).toBe("Active");
  });
});

describe("getDisplayStatus", () => {
  it("returns status as-is when not ACTIVE", () => {
    expect(getDisplayStatus("EXPIRED", "2024-01-01T00:00:00Z")).toBe("EXPIRED");
    expect(getDisplayStatus("CANCELLED", "2024-01-01T00:00:00Z")).toBe("CANCELLED");
  });

  it("returns 'Unknown' when status is undefined", () => {
    expect(getDisplayStatus(undefined, "2024-01-01T00:00:00Z")).toBe("Unknown");
  });

  it("returns 'ACTIVE' when status is ACTIVE and expiry is in future", () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);

    expect(getDisplayStatus("ACTIVE", futureDate.toISOString())).toBe("ACTIVE");
  });

  it("returns 'Expired' when status is ACTIVE but expiry is in past", () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 10);

    expect(getDisplayStatus("ACTIVE", pastDate.toISOString())).toBe("Expired");
  });

  it("returns 'ACTIVE' when status is ACTIVE but no expiresAt provided", () => {
    expect(getDisplayStatus("ACTIVE", undefined)).toBe("ACTIVE");
  });

  it("handles edge case of expiry exactly at current time", () => {
    const now = new Date();
    // At exact same time, subscription is still active (edge case)
    // We use < not <= in the comparison, so equal time means still active
    expect(getDisplayStatus("ACTIVE", now.toISOString())).toBe("ACTIVE");
  });
});
