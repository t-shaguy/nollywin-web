/**
 * Test: No stage/category/difficulty wording in player-facing UI
 * 
 * This test ensures that all stage names, stage numbers, category labels,
 * and difficulty indicators have been removed from the player experience.
 */

import { render, screen } from "@testing-library/react";
import { GameDetails } from "../game-details";
import { QuestionView } from "../question-view";
import { GameResult } from "../game-result";
import type { TriviaQuestion } from "../../data/mock-questions";

// Mock usePlayerDashboard hook
jest.mock("@/hooks/use-player-dashboard", () => ({
  usePlayerDashboard: () => ({
    data: {
      pointsBalance: 1500,
      currentStreak: 5,
      bestStreak: 10,
      gamesPlayed: 25,
      tokensLeft: 10,
      tokenCostPerPlay: 1,
    },
  }),
}));

// Mock game settings API
jest.mock("@/lib/api/game", () => ({
  getGameSettings: jest.fn().mockResolvedValue({
    pointsPerCorrectAnswer: 50,
    secondsPerQuestion: 10,
    leaderboardResetDay: 1,
  }),
}));

describe("No Stage/Category/Difficulty Wording", () => {
  const forbiddenWords = [
    /\bstage\s+\d+/i, // "Stage 1", "Stage 2"
    /\bstage\s+one/i,
    /\bstage\s+two/i,
    /\bstage\s+three/i,
    /\beasy\b/i,
    /\bmedium\b/i,
    /\bhard\b/i,
    /\bbeginner\b/i,
    /\bintermediate\b/i,
    /\badvanced\b/i,
    /\bcategory\b/i,
    /\bdifficulty\b/i,
  ];

  const mockQuestion: TriviaQuestion = {
    id: "q1",
    question: "Which Nollywood movie is currently the highest-grossing film of all time?",
    options: ["The Wedding Party", "Omo Ghetto: The Saga", "Battle on Buka Street", "A Tribe Called Judah"],
    correctIndex: 3,
  };

  it("GameDetails has no forbidden words", () => {
    const { container } = render(
      <GameDetails
        tokenCostPerPlay={1}
        onStartGame={jest.fn()}
        onBack={jest.fn()}
      />
    );

    const text = container.textContent || "";
    
    forbiddenWords.forEach((pattern) => {
      expect(text).not.toMatch(pattern);
    });
  });

  it("QuestionView has no forbidden words", () => {
    const { container } = render(
      <QuestionView
        question={mockQuestion}
        currentQuestion={1}
        totalQuestions={3}
        score={50}
        timeLeft={10}
        selectedIndex={null}
        onAnswer={jest.fn()}
        onNext={jest.fn()}
        isTimeout={false}
        isLastQuestion={false}
        answeredQuestions={[0, 0, 0]}
      />
    );

    const text = container.textContent || "";
    
    forbiddenWords.forEach((pattern) => {
      expect(text).not.toMatch(pattern);
    });
  });

  it("GameResult has no forbidden words", () => {
    const { container } = render(
      <GameResult
        correctCount={2}
        total={3}
        pointsEarned={100}
        onBackHome={jest.fn()}
        onPlayAgain={jest.fn()}
        questionScores={[50, 50, 0]}
      />
    );

    const text = container.textContent || "";
    
    forbiddenWords.forEach((pattern) => {
      expect(text).not.toMatch(pattern);
    });
  });

  it("QuestionView with feedback has no forbidden words", () => {
    const { container } = render(
      <QuestionView
        question={mockQuestion}
        currentQuestion={2}
        totalQuestions={3}
        score={100}
        timeLeft={0}
        selectedIndex={3}
        onAnswer={jest.fn()}
        onNext={jest.fn()}
        isTimeout={false}
        isLastQuestion={false}
        answeredQuestions={[1, 1, 0]}
      />
    );

    const text = container.textContent || "";
    
    forbiddenWords.forEach((pattern) => {
      expect(text).not.toMatch(pattern);
    });
  });

  it("No 'stage' word appears anywhere in rendered components", () => {
    // GameDetails
    const details = render(
      <GameDetails
        tokenCostPerPlay={1}
        onStartGame={jest.fn()}
        onBack={jest.fn()}
      />
    );
    expect(details.container.textContent?.toLowerCase()).not.toContain("stage");
    details.unmount();

    // QuestionView
    const question = render(
      <QuestionView
        question={mockQuestion}
        currentQuestion={1}
        totalQuestions={3}
        score={50}
        timeLeft={10}
        selectedIndex={null}
        onAnswer={jest.fn()}
        onNext={jest.fn()}
        answeredQuestions={[0, 0, 0]}
      />
    );
    expect(question.container.textContent?.toLowerCase()).not.toContain("stage");
    question.unmount();

    // GameResult
    const result = render(
      <GameResult
        correctCount={2}
        total={3}
        pointsEarned={100}
        onBackHome={jest.fn()}
        onPlayAgain={jest.fn()}
        questionScores={[50, 50, 0]}
      />
    );
    expect(result.container.textContent?.toLowerCase()).not.toContain("stage");
  });
});
