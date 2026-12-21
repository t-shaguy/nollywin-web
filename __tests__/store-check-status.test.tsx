/**
 * Tests for "Check status" behavior in store page
 * 
 * Requirements:
 * - SUCCESS: "Payment confirmed." - refetch, close dialog if pending=false
 * - PENDING: "Still waiting for payment confirmation. Try again in a minute."
 * - FAILED: "That payment was not completed. You can start a new one." - clearPaymentStarted
 * - ABANDONED: "That payment was not completed. You can start a new one." - clearPaymentStarted
 * - Network error: "Still pending. Try again in a minute."
 * - No saved reference: Use dashboard flag only
 * - Buttons disabled while checking
 * 
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import StorePage from "@/app/(authenticated)/store/page";

// Mock modules
vi.mock("@/hooks/use-player-dashboard", () => ({
  usePlayerDashboard: vi.fn(),
}));

vi.mock("@/lib/api/subscriptions", () => ({
  getAvailablePackages: vi.fn(),
  getMySubscriptions: vi.fn(),
  purchasePackage: vi.fn(),
}));

vi.mock("@/lib/api/payments", () => ({
  verifyPayment: vi.fn(),
}));

vi.mock("@/store/auth-store", () => ({
  useAuthStore: vi.fn(() => ({
    user: { authUserId: "test-user", firstName: "Test", phoneNumber: "+2341234567890" },
  })),
}));

vi.mock("@/components/pending-payment-banner", () => ({
  PendingPaymentBanner: () => null,
}));

vi.mock("@/lib/utils/payment-state", () => ({
  getPaymentStarted: vi.fn(),
  clearPaymentStarted: vi.fn(),
  savePaymentStarted: vi.fn(),
  formatTimeAgo: vi.fn(() => "a few minutes ago"),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

// Import after mocks
import { usePlayerDashboard } from "@/hooks/use-player-dashboard";
import * as subscriptionsApi from "@/lib/api/subscriptions";
import * as paymentsApi from "@/lib/api/payments";
import * as paymentState from "@/lib/utils/payment-state";

describe("Store Page - Check Status", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  const mockPackages = [
    {
      id: "daily-pkg",
      name: "Daily",
      fee: 100,
      durationDays: 1,
      attemptsIncluded: 1,
      attemptsPeriod: "DAY" as const,
      active: true,
    },
  ];

  const setupDashboard = (hasActiveSubscription: boolean, subscriptionPaymentPending: boolean) => {
    vi.mocked(usePlayerDashboard).mockReturnValue({
      data: {
        hasActiveSubscription,
        subscriptionPaymentPending,
        canPlay: hasActiveSubscription,
        tokensLeft: hasActiveSubscription ? 0 : 0, // 0 tokens so purchase is allowed
        totalPoints: 0,
        tokenCostPerPlay: 1,
        subscription: hasActiveSubscription
          ? { packageName: "Daily", expiresAt: "2026-12-22T23:59:59Z" }
          : null,
        monthlyRank: null,
      } as any,
      isLoading: false,
    } as any);
  };

  describe("verifyPayment SUCCESS", () => {
    it("calls verifyPayment and shows message", async () => {
      const user = userEvent.setup();

      setupDashboard(false, true);
      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);
      vi.mocked(paymentState.getPaymentStarted).mockReturnValue({
        packageName: "Daily",
        startedAt: Date.now(),
        reference: "test-ref-123",
      });

      vi.mocked(paymentsApi.verifyPayment).mockResolvedValue({
        reference: "test-ref-123",
        status: "SUCCESS",
        amountKobo: 10000,
        currency: "NGN",
      });

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      await waitFor(() => expect(screen.getByText("Daily")).toBeInTheDocument());
      await user.click(screen.getByText("Daily"));
      await user.click(screen.getByText("Proceed to Payment"));
      await user.click(screen.getByText("Bank Card"));
      await user.click(screen.getByText(/Confirm Payment/));
      await waitFor(() => expect(screen.getByText("Payment already pending")).toBeInTheDocument());
      
      await user.click(screen.getByText("Check status"));

      // Verify verifyPayment was called with correct reference
      await waitFor(() => {
        expect(paymentsApi.verifyPayment).toHaveBeenCalledWith("test-ref-123");
      });

      // Message should show (SUCCESS message)
      await waitFor(() => {
        expect(screen.getByText(/Payment confirmed/i)).toBeInTheDocument();
      }, { timeout: 5000 });
    });
  });

  describe("verifyPayment PENDING", () => {
    it("shows 'Still waiting for payment confirmation. Try again in a minute.' message", async () => {
      const user = userEvent.setup();

      setupDashboard(false, true);
      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);
      vi.mocked(paymentState.getPaymentStarted).mockReturnValue({
        packageName: "Daily",
        startedAt: Date.now(),
        reference: "test-ref-456",
      });

      // Mock verifyPayment PENDING
      vi.mocked(paymentsApi.verifyPayment).mockResolvedValue({
        reference: "test-ref-456",
        status: "PENDING",
        amountKobo: 10000,
        currency: "NGN",
      });

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText("Daily")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Daily"));
      const proceedButton = screen.getByText("Proceed to Payment");
      await user.click(proceedButton);
      await user.click(screen.getByText("Bank Card"));
      await user.click(screen.getByText(/Confirm Payment/));

      await waitFor(() => {
        expect(screen.getByText("Payment already pending")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Check status"));

      await waitFor(() => {
        expect(
          screen.getByText("Still waiting for payment confirmation. Try again in a minute.")
        ).toBeInTheDocument();
      });
    });
  });

  describe("verifyPayment ABANDONED", () => {
    it("shows 'That payment was not completed. You can start a new one.' and clears record", async () => {
      const user = userEvent.setup();

      setupDashboard(false, true);
      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);
      vi.mocked(paymentState.getPaymentStarted).mockReturnValue({
        packageName: "Daily",
        startedAt: Date.now(),
        reference: "test-ref-789",
      });

      // Mock verifyPayment ABANDONED
      vi.mocked(paymentsApi.verifyPayment).mockResolvedValue({
        reference: "test-ref-789",
        status: "ABANDONED",
        amountKobo: 10000,
        currency: "NGN",
      });

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText("Daily")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Daily"));
      const proceedButton = screen.getByText("Proceed to Payment");
      await user.click(proceedButton);
      await user.click(screen.getByText("Bank Card"));
      await user.click(screen.getByText(/Confirm Payment/));

      await waitFor(() => {
        expect(screen.getByText("Payment already pending")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Check status"));

      await waitFor(() => {
        expect(
          screen.getByText("That payment was not completed. You can start a new one.")
        ).toBeInTheDocument();
      });

      // Verify clearPaymentStarted was called
      expect(paymentState.clearPaymentStarted).toHaveBeenCalled();
    });
  });

  describe("verifyPayment FAILED", () => {
    it("shows 'That payment was not completed. You can start a new one.' and clears record", async () => {
      const user = userEvent.setup();

      setupDashboard(false, true);
      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);
      vi.mocked(paymentState.getPaymentStarted).mockReturnValue({
        packageName: "Daily",
        startedAt: Date.now(),
        reference: "test-ref-failed",
      });

      // Mock verifyPayment FAILED
      vi.mocked(paymentsApi.verifyPayment).mockResolvedValue({
        reference: "test-ref-failed",
        status: "FAILED",
        amountKobo: 10000,
        currency: "NGN",
      });

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText("Daily")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Daily"));
      const proceedButton = screen.getByText("Proceed to Payment");
      await user.click(proceedButton);
      await user.click(screen.getByText("Bank Card"));
      await user.click(screen.getByText(/Confirm Payment/));

      await waitFor(() => {
        expect(screen.getByText("Payment already pending")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Check status"));

      await waitFor(() => {
        expect(
          screen.getByText("That payment was not completed. You can start a new one.")
        ).toBeInTheDocument();
      });

      expect(paymentState.clearPaymentStarted).toHaveBeenCalled();
    });
  });

  describe("verifyPayment network error", () => {
    it("falls back to dashboard flag and shows message", async () => {
      const user = userEvent.setup();

      setupDashboard(false, true);
      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);
      vi.mocked(paymentState.getPaymentStarted).mockReturnValue({
        packageName: "Daily",
        startedAt: Date.now(),
        reference: "test-ref-error",
      });

      vi.mocked(paymentsApi.verifyPayment).mockRejectedValue(new Error("Network error"));

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      await waitFor(() => expect(screen.getByText("Daily")).toBeInTheDocument());
      await user.click(screen.getByText("Daily"));
      await user.click(screen.getByText("Proceed to Payment"));
      await user.click(screen.getByText("Bank Card"));
      await user.click(screen.getByText(/Confirm Payment/));
      await waitFor(() => expect(screen.getByText("Payment already pending")).toBeInTheDocument());

      await user.click(screen.getByText("Check status"));

      await waitFor(() => {
        expect(screen.getByText(/Still pending/i)).toBeInTheDocument();
      }, { timeout: 5000 });
    });
  });

  describe("no saved reference", () => {
    it("uses dashboard flag only and shows message", async () => {
      const user = userEvent.setup();

      setupDashboard(false, true);
      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);
      vi.mocked(paymentState.getPaymentStarted).mockReturnValue(null);

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      await waitFor(() => expect(screen.getByText("Daily")).toBeInTheDocument());
      await user.click(screen.getByText("Daily"));
      await user.click(screen.getByText("Proceed to Payment"));
      await user.click(screen.getByText("Bank Card"));
      await user.click(screen.getByText(/Confirm Payment/));
      await waitFor(() => expect(screen.getByText("Payment already pending")).toBeInTheDocument());

      await user.click(screen.getByText("Check status"));

      await waitFor(() => {
        expect(screen.getByText(/Still pending/i)).toBeInTheDocument();
      }, { timeout: 5000 });

      expect(paymentsApi.verifyPayment).not.toHaveBeenCalled();
    });
  });
});
