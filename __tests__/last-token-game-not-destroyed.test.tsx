/**
 * Last Token Game Not Destroyed Test
 * 
 * Tests that when a player uses their last token:
 * 1. POST /game/attempts succeeds
 * 2. Dashboard refetches and shows hasActiveSubscription:false, tokensLeft:0
 * 3. The running game is NOT destroyed
 * 4. All questions can be answered
 * 5. Result screen shows
 * 6. "Play again" then shows the banner/no tokens state
 * 7. Normal players with tokens still see Start Game
 * 
 * @vitest-environment jsdom
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TriviaFlow } from "@/app/features/game/presentation/trivia-flow";

// Mock modules
vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
  usePathname: vi.fn(() => "/game"),
}));

vi.mock("@/lib/api/game", () => ({
  startAttempt: vi.fn(),
  submitAnswer: vi.fn(),
  getGameSettings: vi.fn(() => Promise.resolve({
    pointsPerCorrectAnswer: 50,
    secondsPerQuestion: 10,
    leaderboardResetDay: 1,
  })),
}));

vi.mock("@/hooks/use-player-dashboard", () => ({
  usePlayerDashboard: vi.fn(),
}));

import { useRouter } from "next/navigation";
import * as gameApi from "@/lib/api/game";
import { usePlayerDashboard } from "@/hooks/use-player-dashboard";

describe("Last Token Game Not Destroyed", () => {
  let queryClient: QueryClient;
  let mockPush: ReturnType<typeof vi.fn>;
  let mockStartAttempt: ReturnType<typeof vi.fn>;
  let mockSubmitAnswer: ReturnType<typeof vi.fn>;
  let dashboardData: any;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    mockPush = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ 
      push: mockPush,
      replace: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
      prefetch: vi.fn(),
    } as any);
    
    mockStartAttempt = vi.fn();
    mockSubmitAnswer = vi.fn();
    vi.mocked(gameApi.startAttempt).mockImplementation(mockStartAttempt);
    vi.mocked(gameApi.submitAnswer).mockImplementation(mockSubmitAnswer);
    
    // Start with 1 token (last token)
    dashboardData = {
      tokensLeft: 1,
      canPlay: true,
      tokenCostPerPlay: 1,
      hasActiveSubscription: true,
      subscriptionPaymentPending: false,
      totalPoints: 100,
      pointsToday: 20,
      monthlyRank: null,
      freeAttemptsLeft: 0,
      unreadNotifications: 0,
      activeRaffles: [],
      displayName: "Test User",
      subscription: {
        packageName: "Daily Plan",
        expiresAt: "2026-12-15T00:00:00Z",
        attemptsIncluded: 1,
        attemptsUsed: 0,
        attemptsRemaining: 1,
        attemptsPeriod: "DAY",
        attemptsResetAt: "2026-12-11T00:00:00Z",
      },
    };
    
    (usePlayerDashboard as any).mockReturnValue({
      data: dashboardData,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const renderFlow = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <TriviaFlow />
      </QueryClientProvider>
    );
  };

  it("(a) Last token: game survives dashboard flip to expired/0 tokens", async () => {
    // Mock 3 questions
    mockStartAttempt.mockResolvedValue({
      gameAttemptId: "attempt_1",
      sequenceNumber: 1,
      totalQuestions: 3,
      stageName: "General",
      difficultyLabel: null,
      questionText: "Question 1?",
      optionA: "A1",
      optionB: "B1",
      optionC: "C1",
      optionD: "D1",
      secondsAllowed: 10,
    });

    mockSubmitAnswer
      .mockResolvedValueOnce({
        isCorrect: true,
        correctOption: "A" as const,
        pointsEarned: 50,
        gameOver: false,
        nextQuestion: {
          gameAttemptId: "attempt_1",
          sequenceNumber: 2,
          totalQuestions: 3,
          stageName: "General",
          difficultyLabel: null,
          questionText: "Question 2?",
          optionA: "A2",
          optionB: "B2",
          optionC: "C2",
          optionD: "D2",
          secondsAllowed: 10,
        },
        summary: null,
      })
      .mockResolvedValueOnce({
        isCorrect: true,
        correctOption: "B" as const,
        pointsEarned: 50,
        gameOver: false,
        nextQuestion: {
          gameAttemptId: "attempt_1",
          sequenceNumber: 3,
          totalQuestions: 3,
          stageName: "General",
          difficultyLabel: null,
          questionText: "Question 3?",
          optionA: "A3",
          optionB: "B3",
          optionC: "C3",
          optionD: "D3",
          secondsAllowed: 10,
        },
        summary: null,
      })
      .mockResolvedValueOnce({
        isCorrect: true,
        correctOption: "C" as const,
        pointsEarned: 50,
        gameOver: true,
        nextQuestion: null,
        summary: { totalPoints: 150 },
      });

    renderFlow();

    // Should show Start Game button
    const startButton = await screen.findByRole("button", { name: /start game/i });
    expect(startButton).toBeInTheDocument();

    // Click Start Game
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(mockStartAttempt).toHaveBeenCalledTimes(1);
    });

    // Question 1 should appear
    await waitFor(() => {
      expect(screen.getByText("Question 1?")).toBeInTheDocument();
    });

    // SIMULATE DASHBOARD FLIP: plan expired, 0 tokens
    act(() => {
      dashboardData.hasActiveSubscription = false;
      dashboardData.tokensLeft = 0;
      dashboardData.canPlay = false;
    });

    // Question 1 should STILL be visible (not destroyed)
    expect(screen.getByText("Question 1?")).toBeInTheDocument();

    // Answer Question 1
    const optionA = screen.getByText("A1");
    fireEvent.click(optionA);

    await waitFor(() => {
      expect(mockSubmitAnswer).toHaveBeenCalledTimes(1);
    });

    // Click Continue to Question 2
    const continueButton1 = await screen.findByText(/Tap to continue/i);
    fireEvent.click(continueButton1);

    // Question 2 should appear (game continues despite tokensLeft=0)
    await waitFor(() => {
      expect(screen.getByText("Question 2?")).toBeInTheDocument();
    });

    // Answer Question 2
    const optionB = screen.getByText("B2");
    fireEvent.click(optionB);

    await waitFor(() => {
      expect(mockSubmitAnswer).toHaveBeenCalledTimes(2);
    });

    // Click Continue to Question 3
    const continueButton2 = await screen.findByText(/Tap to continue/i);
    fireEvent.click(continueButton2);

    // Question 3 should appear
    await waitFor(() => {
      expect(screen.getByText("Question 3?")).toBeInTheDocument();
    });

    // Answer Question 3
    const optionC = screen.getByText("C3");
    fireEvent.click(optionC);

    await waitFor(() => {
      expect(mockSubmitAnswer).toHaveBeenCalledTimes(3);
    });

    // Click to see results
    const seeResultButton = await screen.findByText(/Tap to see result/i);
    fireEvent.click(seeResultButton);

    // Result screen should appear
    await waitFor(() => {
      expect(screen.getByText("Game Over!")).toBeInTheDocument();
      expect(screen.getByText(/you got 3 out of 3 correct/i)).toBeInTheDocument();
    });
  });

  it("(b) Play again after last token shows no tokens state", async () => {
    // Start with expired plan, 0 tokens (after last game)
    dashboardData.hasActiveSubscription = false;
    dashboardData.tokensLeft = 0;
    dashboardData.canPlay = false;

    // Mock a completed game state
    mockStartAttempt.mockResolvedValue({
      gameAttemptId: "attempt_1",
      sequenceNumber: 1,
      totalQuestions: 1,
      stageName: "General",
      difficultyLabel: null,
      questionText: "Question 1?",
      optionA: "A1",
      optionB: "B1",
      optionC: "C1",
      optionD: "D1",
      secondsAllowed: 10,
    });

    mockSubmitAnswer.mockResolvedValue({
      isCorrect: true,
      correctOption: "A" as const,
      pointsEarned: 50,
      gameOver: true,
      nextQuestion: null,
      summary: { totalPoints: 50 },
    });

    renderFlow();

    // Should show "No Tokens Left" or banner
    await waitFor(() => {
      expect(
        screen.getByText(/no tokens left|active subscription required/i)
      ).toBeInTheDocument();
    });
  });

  it("(c) Normal player with tokens sees Start Game", async () => {
    // Reset to normal state with tokens
    dashboardData.hasActiveSubscription = true;
    dashboardData.tokensLeft = 5;
    dashboardData.canPlay = true;

    renderFlow();

    // Should show Start Game button
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /start game/i })).toBeInTheDocument();
    });

    // Should NOT show banner
    expect(screen.queryByText(/active subscription required/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/no tokens left/i)).not.toBeInTheDocument();
  });
});
