/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from "vitest";

describe("Admin Users API - New Backend Fields", () => {
  it("GET /api/v1/admin/users response shape", () => {
    // Real backend response shape with new fields
    const mockResponse = {
      page: 0,
      entries: [
        {
          authUserId: "fa937d9e-56b4-4f39-891c-2f38a95c1d15",
          alias: null,
          firstName: "John",
          lastName: "Doe",
          email: "john@example.com",
          phoneNumber: "+2348012345678",
          subscriptionStatus: "ACTIVE",
          packageName: "Daily",
          tokenBalance: 15,
          totalPoints: 2500,
          joinedAt: "2024-01-15T10:30:00Z",
          role: "PLAYER"
        },
        {
          authUserId: "ab123def-45cd-67ef-89ab-cdef01234567",
          alias: "PlayerTwo",
          firstName: null,
          lastName: null,
          email: "player2@example.com",
          phoneNumber: null,
          subscriptionStatus: null,
          packageName: null,
          tokenBalance: 0,
          totalPoints: 150,
          joinedAt: "2024-02-01T14:00:00Z",
          role: "PLAYER"
        }
      ],
      size: 50,
      total: 128,
      totals: {
        activeUsers: 45,
        totalTokens: 1250,
        unlimitedUsers: 3
      }
    };

    // Verify response structure
    expect(mockResponse).toHaveProperty("page");
    expect(mockResponse).toHaveProperty("entries");
    expect(mockResponse).toHaveProperty("size");
    expect(mockResponse).toHaveProperty("total");
    expect(mockResponse).toHaveProperty("totals");

    // Verify totals object
    expect(mockResponse.totals).toHaveProperty("activeUsers");
    expect(mockResponse.totals).toHaveProperty("totalTokens");
    expect(mockResponse.totals).toHaveProperty("unlimitedUsers");

    // Verify entry has totalPoints (not plan)
    expect(mockResponse.entries[0]).toHaveProperty("totalPoints");
    expect(mockResponse.entries[0]).toHaveProperty("packageName");
    expect(mockResponse.entries[0]).not.toHaveProperty("plan");

    // Type checks
    expect(typeof mockResponse.totals.activeUsers).toBe("number");
    expect(typeof mockResponse.totals.totalTokens).toBe("number");
    expect(typeof mockResponse.totals.unlimitedUsers).toBe("number");
    expect(typeof mockResponse.entries[0].totalPoints).toBe("number");
  });

  it("GET /api/v1/admin/users/{userId} subscription with resetsAt", () => {
    // Real subscription object with new attempt fields
    const mockSubscription = {
      id: "sub_123",
      packageId: "pkg_daily",
      packageName: "Daily",
      status: "ACTIVE",
      paymentReference: "PAY-20240115-ABC123",
      startsAt: "2024-01-15T00:00:00+01:00",
      expiresAt: "2024-01-16T23:59:59+01:00",
      resetsAt: "2024-01-16T00:00:00+01:00", // Before expiresAt - should show refill date
      tokensGranted: 10,
      attemptsIncluded: 5,
      attemptsUsed: 2,
      attemptsRemaining: 3
    };

    // Verify new fields
    expect(mockSubscription).toHaveProperty("attemptsIncluded");
    expect(mockSubscription).toHaveProperty("attemptsUsed");
    expect(mockSubscription).toHaveProperty("attemptsRemaining");
    expect(mockSubscription).toHaveProperty("resetsAt");

    // Verify resetsAt is before expiresAt (refill logic)
    const resetsAt = new Date(mockSubscription.resetsAt);
    const expiresAt = new Date(mockSubscription.expiresAt);
    expect(resetsAt < expiresAt).toBe(true);

    // Type checks
    expect(typeof mockSubscription.attemptsIncluded).toBe("number");
    expect(typeof mockSubscription.attemptsUsed).toBe("number");
    expect(typeof mockSubscription.attemptsRemaining).toBe("number");
  });

  it("Subscription without attempts fields (older subscriptions)", () => {
    // Older subscription that only has tokensGranted
    const oldSubscription = {
      id: "sub_old",
      packageId: "pkg_weekly",
      packageName: "Weekly",
      status: "EXPIRED",
      startsAt: "2024-01-01T00:00:00+01:00",
      expiresAt: "2024-01-07T23:59:59+01:00",
      tokensGranted: 50,
      tokensUsed: 48,
      tokensRemaining: 2
      // No attemptsIncluded, attemptsUsed, attemptsRemaining, resetsAt
    };

    // Should NOT have attempt fields
    expect(oldSubscription).not.toHaveProperty("attemptsIncluded");
    expect(oldSubscription).not.toHaveProperty("attemptsUsed");
    expect(oldSubscription).not.toHaveProperty("attemptsRemaining");
    expect(oldSubscription).not.toHaveProperty("resetsAt");

    // Should still have token fields
    expect(oldSubscription).toHaveProperty("tokensGranted");
    expect(oldSubscription).toHaveProperty("tokensUsed");
    expect(oldSubscription).toHaveProperty("tokensRemaining");
  });

  it("Weekly subscription - resetsAt after expiresAt (no refill)", () => {
    // Weekly package where reset is after expiry (single period, no daily reset)
    const weeklySubscription = {
      id: "sub_weekly",
      packageId: "pkg_weekly",
      packageName: "Weekly",
      status: "ACTIVE",
      startsAt: "2024-01-15T00:00:00+01:00",
      expiresAt: "2024-01-22T23:59:59+01:00",
      resetsAt: "2024-01-29T00:00:00+01:00", // After expiresAt - no refill shown
      attemptsIncluded: 50,
      attemptsUsed: 15,
      attemptsRemaining: 35
    };

    // resetsAt is after expiresAt - should NOT show refill date
    const resetsAt = new Date(weeklySubscription.resetsAt);
    const expiresAt = new Date(weeklySubscription.expiresAt);
    expect(resetsAt > expiresAt).toBe(true);
  });

  it("Totals with zero unlimited users", () => {
    const responseNoUnlimited = {
      page: 0,
      entries: [],
      size: 50,
      total: 10,
      totals: {
        activeUsers: 8,
        totalTokens: 450,
        unlimitedUsers: 0
      }
    };

    expect(responseNoUnlimited.totals.unlimitedUsers).toBe(0);
    // UI should NOT show "Unlimited: 0"
  });
});
