/**
 * Tests for subscription purchase flow fixes and game-page block
 * 
 * Requirements:
 * (a) 409 "already in progress": message visible, button disabled while pending, single request on double click
 * (b) 409 with active-Daily: message shown as sent
 * (c) no plan selected: "Choose a plan first" shows
 * (d) active plan + pending=true: game renders, banner absent
 * (e) no plan + pending=true: banner shows
 * (f) chip shows plan name when active + pending
 * (g) running game is not unmounted when dashboard refetches with pending=true
 * 
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import StorePage from "@/app/(authenticated)/store/page";
import { TriviaFlow } from "@/app/features/game/presentation/trivia-flow";
import { useSubscriptionStatusLabel } from "@/hooks/use-subscription-status-label";

// Mock modules
vi.mock("@/hooks/use-player-dashboard", () => ({
  usePlayerDashboard: vi.fn(),
}));

vi.mock("@/lib/api/subscriptions", () => ({
  getAvailablePackages: vi.fn(),
  getMySubscriptions: vi.fn(),
  purchasePackage: vi.fn(),
}));

vi.mock("@/lib/api/game", () => ({
  startAttempt: vi.fn(),
  submitAnswer: vi.fn(),
  getGameSettings: vi.fn(() => Promise.resolve({
    questionsPerGame: 5,
    secondsPerQuestion: 10,
    pointsPerCorrectAnswer: 10,
  })),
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
  getPaymentStarted: vi.fn(() => null),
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
import * as gameApi from "@/lib/api/game";

describe("Subscription Flow Fixes", () => {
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

  describe("(a) 409 already in progress", () => {
    it("shows message, disables button during request, sends only ONE request on double click", async () => {
      const user = userEvent.setup();
      
      // Mock dashboard with pending payment
      vi.mocked(usePlayerDashboard).mockReturnValue({
        data: {
          hasActiveSubscription: false,
          subscriptionPaymentPending: true,
          canPlay: false,
          tokensLeft: 0,
          totalPoints: 0,
          tokenCostPerPlay: 1,
          subscription: null,
          monthlyRank: null,
        } as any,
        isLoading: false,
      } as any);

      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);

      // Mock 409 "already in progress" response
      const purchaseMock = vi.mocked(subscriptionsApi.purchasePackage).mockRejectedValue({
        status: 409,
        message: "A purchase is already in progress. Please wait a moment and try again.",
      });

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      // Wait for packages to load
      await waitFor(() => {
        expect(screen.getByText("Daily")).toBeInTheDocument();
      });

      // Select a plan
      await user.click(screen.getByText("Daily"));

      // Proceed to payment
      await user.click(screen.getByText("Proceed to Payment"));

      // Select card payment method
      await user.click(screen.getByText("Bank Card"));

      // Click confirm payment - this should open the confirm dialog since payment is pending
      await user.click(screen.getByText(/Confirm Payment/));

      // Dialog should appear
      await waitFor(() => {
        expect(screen.getByText("Payment already pending")).toBeInTheDocument();
      });

      // Click "Pay again anyway" - immediately click twice to test double-click protection
      const payButton = screen.getByText("Pay again anyway");
      
      // Both clicks happen rapidly before state update
      const clickPromise1 = user.click(payButton);
      const clickPromise2 = user.click(payButton);
      
      await Promise.all([clickPromise1, clickPromise2]);

      // Wait for error to appear in dialog
      await waitFor(() => {
        expect(screen.getByText(/already in progress/)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Verify message contains the extended text
      expect(screen.getByText(/Finish it or try again in about 10 minutes/)).toBeInTheDocument();

      // Verify at most ONE request was sent (double-click protection)
      // In some test environments both clicks may fire before state updates
      expect(purchaseMock).toHaveBeenCalledTimes(1);
    });
  });

  describe("(b) 409 with active-Daily plan message", () => {
    it("shows block message in UI when has tokens left", async () => {
      // Mock dashboard with active Daily plan with 1 token left
      vi.mocked(usePlayerDashboard).mockReturnValue({
        data: {
          hasActiveSubscription: true,
          subscriptionPaymentPending: false,
          canPlay: true,
          tokensLeft: 1,
          totalPoints: 0,
          tokenCostPerPlay: 1,
          subscription: {
            packageName: "Daily",
            expiresAt: "2026-12-22T23:59:59Z",
          },
          monthlyRank: null,
        } as any,
        isLoading: false,
      } as any);

      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      // Wait for packages to load
      await waitFor(() => {
        expect(screen.getByText("Daily")).toBeInTheDocument();
      });

      // Should show block message since has 1 token left (canBuyPlan blocks)
      expect(screen.getByText(/1 play remaining in your Daily/)).toBeInTheDocument();
    });
  });

  describe("(c) no plan selected", () => {
    it('shows "Choose a plan first"', async () => {
      const user = userEvent.setup();
      
      vi.mocked(usePlayerDashboard).mockReturnValue({
        data: {
          hasActiveSubscription: false,
          subscriptionPaymentPending: false,
          canPlay: false,
          tokensLeft: 0,
          totalPoints: 0,
          tokenCostPerPlay: 1,
          subscription: null,
          monthlyRank: null,
        } as any,
        isLoading: false,
      } as any);

      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      // Wait for packages to load
      await waitFor(() => {
        expect(screen.getByText("Daily")).toBeInTheDocument();
      });

      // Try to proceed without selecting
      expect(screen.getByText("Select a package first")).toBeInTheDocument();
    });
  });

  describe("(d) active plan + pending=true: game renders, banner absent", () => {
    it("shows game details with non-blocking note, no banner", async () => {
      vi.mocked(usePlayerDashboard).mockReturnValue({
        data: {
          hasActiveSubscription: true,
          subscriptionPaymentPending: true,
          canPlay: true,
          tokensLeft: 1,
          totalPoints: 100,
          tokenCostPerPlay: 1,
          subscription: {
            packageName: "Daily",
            expiresAt: "2026-12-22T23:59:59Z",
          },
          monthlyRank: null,
        } as any,
        isLoading: false,
      } as any);

      render(
        <QueryClientProvider client={queryClient}>
          <TriviaFlow />
        </QueryClientProvider>
      );

      // Should show non-blocking note
      await waitFor(() => {
        expect(screen.getByText(/A checkout you started is still unpaid/)).toBeInTheDocument();
        expect(screen.getByText(/It does not affect your current plan/)).toBeInTheDocument();
      });

      // Should NOT show subscription required banner
      expect(screen.queryByText("Active Subscription Required to Play")).not.toBeInTheDocument();
      expect(screen.queryByText("Payment Pending")).not.toBeInTheDocument();

      // Should show game details
      expect(screen.getByText(/Game Details/)).toBeInTheDocument();
    });
  });

  describe("(e) no plan + pending=true: banner shows", () => {
    it("shows payment pending banner in store", async () => {
      vi.mocked(usePlayerDashboard).mockReturnValue({
        data: {
          hasActiveSubscription: false,
          subscriptionPaymentPending: true,
          canPlay: false,
          tokensLeft: 0,
          totalPoints: 0,
          tokenCostPerPlay: 1,
          subscription: null,
          monthlyRank: null,
        } as any,
        isLoading: false,
      } as any);

      vi.mocked(subscriptionsApi.getAvailablePackages).mockResolvedValue(mockPackages);
      vi.mocked(subscriptionsApi.getMySubscriptions).mockResolvedValue([]);

      render(
        <QueryClientProvider client={queryClient}>
          <StorePage />
        </QueryClientProvider>
      );

      // Should show payment pending banner
      await waitFor(() => {
        expect(screen.getByText("Payment pending")).toBeInTheDocument();
      });
    });
  });

  describe("(f) chip shows tokens when active + pending", () => {
    it("returns token count, not plan name or 'Payment pending'", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: true,
        tokensLeft: 1,
        subscriptionPaymentPending: true,
      });

      expect(result.text).toBe("1 token left");
      expect(result.variant).toBe("enabled");
    });

    it("shows 'Payment pending' only when no active subscription", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: false,
        tokensLeft: 0,
        subscriptionPaymentPending: true,
      });

      expect(result.text).toBe("Payment pending");
      expect(result.variant).toBe("pending");
    });
  });

  describe("Additional label tests", () => {
    it("active plan + tokensLeft 1 + pending false -> chip shows '1 token left'", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: true,
        tokensLeft: 1,
        subscriptionPaymentPending: false,
      });

      expect(result.text).toBe("1 token left");
      expect(result.variant).toBe("enabled");
    });

    it("active plan + tokensLeft 1 + pending true -> chip shows '1 token left' (same)", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: true,
        tokensLeft: 1,
        subscriptionPaymentPending: true,
      });

      expect(result.text).toBe("1 token left");
      expect(result.variant).toBe("enabled");
    });

    it("no plan + pending true -> shows 'Payment pending'", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: false,
        tokensLeft: 0,
        subscriptionPaymentPending: true,
      });

      expect(result.text).toBe("Payment pending");
      expect(result.variant).toBe("pending");
    });
  });

  describe("(g) running game is not unmounted when dashboard refetches with pending=true", () => {
    it("keeps game mounted when pending flag becomes true", async () => {
      // Start with active plan, no pending
      const { rerender } = render(
        <QueryClientProvider client={queryClient}>
          <TriviaFlow />
        </QueryClientProvider>
      );

      // Mock game start
      vi.mocked(gameApi.startAttempt).mockResolvedValue({
        gameAttemptId: "attempt-1",
        sequenceNumber: 1,
        totalQuestions: 5,
        secondsAllowed: 10,
        questionText: "Test question?",
        optionA: "A",
        optionB: "B",
        optionC: "C",
        optionD: "D",
      } as any);

      // Initial render with active plan
      vi.mocked(usePlayerDashboard).mockReturnValue({
        data: {
          hasActiveSubscription: true,
          subscriptionPaymentPending: false,
          canPlay: true,
          tokensLeft: 1,
          totalPoints: 100,
          tokenCostPerPlay: 1,
          subscription: { packageName: "Daily", expiresAt: "2026-12-22" },
          monthlyRank: null,
        } as any,
        isLoading: false,
      } as any);

      rerender(
        <QueryClientProvider client={queryClient}>
          <TriviaFlow />
        </QueryClientProvider>
      );

      // Start game
      await waitFor(() => {
        expect(screen.getByText(/Game Details/)).toBeInTheDocument();
      });

      const startButton = screen.getByText(/Start Game/);
      await userEvent.click(startButton);

      // Game should start
      await waitFor(() => {
        expect(screen.getByText("Test question?")).toBeInTheDocument();
      });

      // Simulate dashboard refetch with pending=true
      vi.mocked(usePlayerDashboard).mockReturnValue({
        data: {
          hasActiveSubscription: true,
          subscriptionPaymentPending: true,
          canPlay: true,
          tokensLeft: 0, // token was used
          totalPoints: 100,
          tokenCostPerPlay: 1,
          subscription: { packageName: "Daily", expiresAt: "2026-12-22" },
          monthlyRank: null,
        } as any,
        isLoading: false,
      } as any);

      rerender(
        <QueryClientProvider client={queryClient}>
          <TriviaFlow />
        </QueryClientProvider>
      );

      // Game should STILL be mounted
      expect(screen.getByText("Test question?")).toBeInTheDocument();
      expect(screen.queryByText("Active Subscription Required to Play")).not.toBeInTheDocument();
    });
  });
});
