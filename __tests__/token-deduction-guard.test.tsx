/**
 * Token Deduction Guard Tests
 * Tests that rapid clicks and in-flight guards work correctly
 */

import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { TriviaFlow } from "@/app/features/game/presentation/trivia-flow";
import * as gameApi from "@/lib/api/game";
import { usePlayerDashboard } from "@/hooks/use-player-dashboard";

// Mock Next.js navigation
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(() => "/trivia"),
}));

// Mock game API
jest.mock("@/lib/api/game");

// Mock dashboard hook
jest.mock("@/hooks/use-player-dashboard");

describe("Token Deduction Guards", () => {
  let queryClient: QueryClient;
  let mockPush: jest.Mock;
  let mockStartAttempt: jest.Mock;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    mockPush = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    
    mockStartAttempt = jest.fn();
    (gameApi.startAttempt as jest.Mock) = mockStartAttempt;
    
    (usePlayerDashboard as jest.Mock).mockReturnValue({
      data: {
        tokensLeft: 3,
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
        subscription: null,
      },
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const renderFlow = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <TriviaFlow />
      </QueryClientProvider>
    );
  };

  it("Rapid double-click on Start Game sends only ONE API call", async () => {
    mockStartAttempt.mockResolvedValue({
      gameAttemptId: "attempt_1",
      sequenceNumber: 1,
      totalQuestions: 3,
      stageName: "General",
      difficultyLabel: null,
      questionText: "What is 2+2?",
      optionA: "3",
      optionB: "4",
      optionC: "5",
      optionD: "6",
      secondsAllowed: 10,
    });

    renderFlow();

    const startButton = await screen.findByRole("button", { name: /start game/i });
    
    // Rapid fire 3 clicks
    fireEvent.click(startButton);
    fireEvent.click(startButton);
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(mockStartAttempt).toHaveBeenCalledTimes(1);
    });
  });

  it("Start Game button disables and shows spinner while request is in-flight", async () => {
    mockStartAttempt.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve({
        gameAttemptId: "attempt_1",
        sequenceNumber: 1,
        totalQuestions: 3,
        stageName: "General",
        difficultyLabel: null,
        questionText: "What is 2+2?",
        optionA: "3",
        optionB: "4",
        optionC: "5",
        optionD: "6",
        secondsAllowed: 10,
      }), 500))
    );

    renderFlow();

    const startButton = await screen.findByRole("button", { name: /start game/i });
    
    fireEvent.click(startButton);

    // Button should show "Starting..." immediately
    await waitFor(() => {
      expect(screen.getByText(/starting/i)).toBeInTheDocument();
    });

    // Button should be disabled
    expect(startButton).toBeDisabled();
  });

  it("Game continues after tokensLeft becomes 0 during play", async () => {
    let dashboardData = {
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
      subscription: null,
    };

    (usePlayerDashboard as jest.Mock).mockReturnValue({
      data: dashboardData,
    });

    mockStartAttempt.mockResolvedValue({
      gameAttemptId: "attempt_1",
      sequenceNumber: 1,
      totalQuestions: 3,
      stageName: "General",
      difficultyLabel: null,
      questionText: "What is 2+2?",
      optionA: "3",
      optionB: "4",
      optionC: "5",
      optionD: "6",
      secondsAllowed: 10,
    });

    const mockSubmitAnswer = jest.fn().mockResolvedValue({
      isCorrect: true,
      correctOption: "B" as const,
      pointsEarned: 50,
      gameOver: false,
      nextQuestion: {
        gameAttemptId: "attempt_1",
        sequenceNumber: 2,
        totalQuestions: 3,
        stageName: "General",
        difficultyLabel: null,
        questionText: "What is 3+3?",
        optionA: "5",
        optionB: "6",
        optionC: "7",
        optionD: "8",
        secondsAllowed: 10,
      },
      summary: null,
    });
    (gameApi.submitAnswer as jest.Mock) = mockSubmitAnswer;

    renderFlow();

    // Start game with 1 token
    const startButton = await screen.findByRole("button", { name: /start game/i });
    fireEvent.click(startButton);

    // Wait for question to load
    await waitFor(() => {
      expect(screen.getByText("What is 2+2?")).toBeInTheDocument();
    });

    // Simulate dashboard refetch reducing tokens to 0
    dashboardData.tokensLeft = 0;
    dashboardData.canPlay = false;

    // Answer the question
    const optionB = screen.getByText("4");
    fireEvent.click(optionB);

    // Wait for feedback
    await waitFor(() => {
      expect(mockSubmitAnswer).toHaveBeenCalled();
    });

    // Click continue to next question
    const continueButton = await screen.findByRole("button", { name: /continue/i });
    fireEvent.click(continueButton);

    // Should show next question (game continues despite tokensLeft = 0)
    await waitFor(() => {
      expect(screen.getByText("What is 3+3?")).toBeInTheDocument();
    });
  });

  it("Play Again button disables and shows spinner while starting new game", async () => {
    mockStartAttempt
      .mockResolvedValueOnce({
        gameAttemptId: "attempt_1",
        sequenceNumber: 1,
        totalQuestions: 1,
        stageName: "General",
        difficultyLabel: null,
        questionText: "What is 2+2?",
        optionA: "3",
        optionB: "4",
        optionC: "5",
        optionD: "6",
        secondsAllowed: 10,
      })
      .mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({
          gameAttemptId: "attempt_2",
          sequenceNumber: 1,
          totalQuestions: 1,
          stageName: "General",
          difficultyLabel: null,
          questionText: "What is 3+3?",
          optionA: "5",
          optionB: "6",
          optionC: "7",
          optionD: "8",
          secondsAllowed: 10,
        }), 500))
      );

    const mockSubmitAnswer = jest.fn().mockResolvedValue({
      isCorrect: true,
      correctOption: "B" as const,
      pointsEarned: 50,
      gameOver: true,
      nextQuestion: null,
      summary: { totalPoints: 50 },
    });
    (gameApi.submitAnswer as jest.Mock) = mockSubmitAnswer;

    renderFlow();

    // Start first game
    const startButton = await screen.findByRole("button", { name: /start game/i });
    fireEvent.click(startButton);

    // Answer and complete game
    await waitFor(() => {
      expect(screen.getByText("What is 2+2?")).toBeInTheDocument();
    });

    const optionB = screen.getByText("4");
    fireEvent.click(optionB);

    await waitFor(() => {
      expect(mockSubmitAnswer).toHaveBeenCalled();
    });

    // Click to see results
    const seeResultButton = await screen.findByRole("button");
    fireEvent.click(seeResultButton);

    // Should show results
    await waitFor(() => {
      expect(screen.getByText("Game Over!")).toBeInTheDocument();
    });

    // Click Play Again
    const playAgainButton = screen.getByRole("button", { name: /play again/i });
    fireEvent.click(playAgainButton);

    // Should show "Starting..." spinner
    await waitFor(() => {
      expect(screen.getByText(/starting/i)).toBeInTheDocument();
    });

    expect(playAgainButton).toBeDisabled();
  });
});
