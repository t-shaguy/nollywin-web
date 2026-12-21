"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GameDetails } from "./game-details";
import { QuestionView } from "./question-view";
import { GameResult } from "./game-result";
import { SubscriptionRequiredBanner } from "@/components/ui/subscription-banner";
import * as gameApi from "@/lib/api/game";
import { usePlayerDashboard } from "@/hooks/use-player-dashboard";
import type { ApiError } from "@/lib/api/client";
import type { GameQuestion } from "@/lib/api/game";
import type { TriviaQuestion } from "../data/mock-questions";

type Step = "details" | "playing" | "result" | "error";

// Adapter to convert GameQuestion to TriviaQuestion format expected by UI
// Note: correctIndex is NOT known at question display time - only after answer submission
function adaptQuestion(apiQuestion: GameQuestion, correctOption?: "A" | "B" | "C" | "D"): TriviaQuestion {
  const options: [string, string, string, string] = [
    apiQuestion.optionA,
    apiQuestion.optionB,
    apiQuestion.optionC,
    apiQuestion.optionD,
  ];
  
  // Map correctOption to index (only available after submission)
  const correctIndexMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
  const correctIndex = correctOption ? (correctIndexMap[correctOption] ?? 0) : 0;
  
  return {
    id: apiQuestion.gameAttemptId, // Use gameAttemptId as unique identifier
    question: apiQuestion.questionText,
    options,
    correctIndex,
  };
}

export function TriviaFlow() {
  const router = useRouter();
  const queryClient = useQueryClient();
  
  // Get token cost from unified dashboard hook
  const { data: dashboard } = usePlayerDashboard();
  const tokenCostPerPlay = dashboard?.tokenCostPerPlay ?? 1;
  
  // API-driven state
  const [currentQuestion, setCurrentQuestion] = useState<GameQuestion | null>(null);
  const [pendingQuestion, setPendingQuestion] = useState<GameQuestion | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [totalQuestions, setTotalQuestions] = useState<number>(0);
  const [currentSequence, setCurrentSequence] = useState<number>(0);
  
  // Score tracking - track points per question, not just correct/wrong
  const [questionScores, setQuestionScores] = useState<number[]>([]); // Points earned per question
  
  // UI state
  const [step, setStep] = useState<Step>("details");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(10);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [lastAnswerCorrect, setLastAnswerCorrect] = useState(false);
  const [lastCorrectOption, setLastCorrectOption] = useState<"A" | "B" | "C" | "D" | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // In-flight guard to prevent double-clicking start
  const startingGameRef = useRef(false);

  const startGame = async () => {
    // Guard: prevent concurrent start attempts
    if (startingGameRef.current) return;
    
    startingGameRef.current = true;
    setError(null);
    
    try {
      // V37: Start a new attempt - debits 1 token on backend (subscription-only)
      // Returns first question directly (not wrapped)
      const question = await gameApi.startAttempt();
      
      setAttemptId(question.gameAttemptId);
      setCurrentQuestion(question);
      setTotalQuestions(question.totalQuestions);
      setCurrentSequence(question.sequenceNumber);
      setSelectedIndex(null);
      setTimeLeft(question.secondsAllowed);
      setQuestionScores([]);
      setStep("playing");
      
      // V37: Refresh dashboard to update tokensLeft and draw points
      try {
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["draws", "active"] });
      } catch (err) {
        console.error("Failed to refresh dashboard after game start:", err);
      }
    } catch (err) {
      const apiError = err as ApiError;
      
      // V37: Handle 402 Payment Required (no subscription or no tokens)
      if (apiError.status === 402) {
        setError("You need an active subscription with tokens to play. Get a plan to continue.");
        setTimeout(() => router.push("/store"), 2500);
        return;
      }
      
      // Generic error
      setError(apiError.message || "Failed to start game");
    } finally {
      startingGameRef.current = false;
    }
  };

  const handleAnswer = async (optionIndex: number) => {
    if (selectedIndex !== null || !attemptId || !currentQuestion) return;
    
    setSelectedIndex(optionIndex);
    setIsSubmitting(true);
    
    try {
      // Map index to A/B/C/D
      const options = ["A", "B", "C", "D"] as const;
      const selectedOption = options[optionIndex];
      
      // Submit answer to server
      const response = await gameApi.submitAnswer(attemptId, { selectedOption });
      
      setLastAnswerCorrect(response.isCorrect);
      setLastCorrectOption(response.correctOption);
      setShowFeedback(true);
      
      // Record points for THIS question (the one currently displayed)
      setQuestionScores((prev) => [...prev, response.pointsEarned]);
      
      // If game is over or no next question, show results
      if (response.gameOver || !response.nextQuestion) {
        // Log summary if present
        if (response.summary) {
          console.log("Game summary:", response.summary);
        }
        
        // V37: Refresh dashboard to update tokensLeft and draw points after game end
        try {
          queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          queryClient.invalidateQueries({ queryKey: ["draws", "active"] });
          queryClient.invalidateQueries({ queryKey: ["raffle-history"] });
        } catch (err) {
          console.error("[TRIVIA] Failed to refresh dashboard after game end:", err);
        }
        
        // DO NOT auto-redirect on last question - let user click "Tap to see result" button
        // The button will call handleNextAfterAnswer which will navigate to results
        setPendingQuestion(null); // Mark as no next question
      } else {
        // Do NOT swap currentQuestion yet — just stash it.
        // The user is still looking at feedback for the question they 
        // just answered. currentQuestion must not change until they 
        // click Continue.
        setPendingQuestion(response.nextQuestion);
      }
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError.message || "Failed to submit answer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTimeout = async () => {
    if (selectedIndex !== null || !attemptId || !currentQuestion) return;
    
    // Mark as timeout by setting selectedIndex to -1 (sentinel value)
    setSelectedIndex(-1);
    setIsSubmitting(true);
    
    try {
      // Submit timeout to server - use option A as placeholder (backend will mark as wrong/timeout)
      const response = await gameApi.submitAnswer(attemptId, { selectedOption: "A" });
      
      // Timeout is always wrong
      setLastAnswerCorrect(false);
      setLastCorrectOption(response.correctOption);
      setShowFeedback(true);
      
      // Record points for THIS question (should be 0 on timeout)
      setQuestionScores((prev) => [...prev, response.pointsEarned]);
      
      // If game is over or no next question, show results
      if (response.gameOver || !response.nextQuestion) {
        // Log summary if present
        if (response.summary) {
          console.log("Game summary:", response.summary);
        }
        
        // V37: Refresh dashboard to update tokensLeft and draw points after timeout
        try {
          queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          queryClient.invalidateQueries({ queryKey: ["draws", "active"] });
          queryClient.invalidateQueries({ queryKey: ["raffle-history"] });
        } catch (err) {
          console.error("[TRIVIA] Failed to refresh dashboard after timeout:", err);
        }
        
        // DO NOT auto-redirect on last question - let user click button
        setPendingQuestion(null); // Mark as no next question
      } else {
        setPendingQuestion(response.nextQuestion);
      }
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError.message || "Failed to submit answer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNextAfterAnswer = () => {
    // If no pending question, game is over - navigate to results
    if (!pendingQuestion) {
      setStep("result");
      return;
    }
    
    // Promote pending question to current
    setCurrentQuestion(pendingQuestion);
    setCurrentSequence(pendingQuestion.sequenceNumber);
    setTimeLeft(pendingQuestion.secondsAllowed);
    setPendingQuestion(null);
    
    // Reset feedback state for the question that's now showing
    setSelectedIndex(null);
    setShowFeedback(false);
    setLastCorrectOption(null);
  };

  // Countdown timer per question
  useEffect(() => {
    if (step !== "playing" || selectedIndex !== null || !currentQuestion) return;
    
    if (timeLeft <= 0) {
      // Timeout - handle as timeout (no answer selected)
      handleTimeout();
      return;
    }
    
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, timeLeft, selectedIndex, currentQuestion]);

  const backToDashboard = () => {
    // V37: Refresh dashboard to update tokensLeft and draw points after game
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["draws", "active"] });
    queryClient.invalidateQueries({ queryKey: ["raffle-history"] });
    router.push("/home");
  };

  const restartGame = () => {
    // Guard: prevent concurrent restarts
    if (startingGameRef.current) return;
    
    setStep("details");
    setAttemptId(null);
    setCurrentQuestion(null);
    setPendingQuestion(null);
    setCurrentSequence(0);
    setTotalQuestions(0);
    setSelectedIndex(null);
    setTimeLeft(10);
    setShowFeedback(false);
    setQuestionScores([]);
    setError(null);
  };

  // Error view
  if (step === "error" || error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] md:min-h-screen px-4 py-8">
        <div className="max-w-md w-full bg-card border border-border rounded-lg p-5 md:p-6 text-center space-y-4">
          <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
            <span className="text-2xl sm:text-3xl">⚠️</span>
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-bold">Error</h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-2 break-words">{error}</p>
          </div>
          <button
            onClick={restartGame}
            className="w-full bg-primary text-white rounded-lg py-3 font-medium hover:opacity-90 min-h-[48px] text-sm sm:text-base"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (step === "details") {
    // Apply subscription gate ONLY on the details step (before game starts)
    // Block only when NO active subscription - payment pending does NOT block if plan is active
    const hasActiveSubscription = dashboard?.hasActiveSubscription ?? false;
    const paymentPending = dashboard?.subscriptionPaymentPending ?? false;
    const canPlay = dashboard?.canPlay ?? false;
    const tokensLeft = dashboard?.tokensLeft ?? null;
    
    // Block if no active subscription (payment pending with no active plan)
    if (!hasActiveSubscription) {
      return <SubscriptionRequiredBanner showCta paymentPending={paymentPending} />;
    }
    
    // Show insufficient tokens state if canPlay is false but has subscription
    if (!canPlay && tokensLeft === 0) {
      return (
        <div className="max-w-2xl mx-auto px-4 py-6 md:py-10 space-y-5 md:space-y-6">
          <div className="flex items-center gap-3 md:gap-4">
            <button
              onClick={backToDashboard}
              className="min-h-[44px] min-w-[44px] h-11 w-11 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors flex-shrink-0"
              aria-label="Go back"
            >
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-lg sm:text-xl font-bold">Game Details</h1>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6 text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
              <Coins size={32} className="text-destructive" />
            </div>
            <div>
              <h3 className="text-lg font-bold">No Tokens Left</h3>
              <p className="text-sm text-muted-foreground mt-2">
                You've used all your tokens for this period. Visit Packages to get more tokens or wait for your tokens to reset.
              </p>
            </div>
            <Button
              onClick={() => router.push("/store")}
              className="w-full bg-brand-gradient text-white hover:opacity-90"
            >
              View Packages
            </Button>
          </div>
        </div>
      );
    }
    
    return (
      <>
        {/* Show non-blocking note if payment is pending with active plan */}
        {paymentPending && hasActiveSubscription && (
          <div className="max-w-2xl mx-auto px-4 pt-4">
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-3 py-2 text-xs text-yellow-700 dark:text-yellow-400">
              A checkout you started is still unpaid. It does not affect your current plan.
            </div>
          </div>
        )}
        <GameDetails
          tokenCostPerPlay={tokenCostPerPlay}
          onStartGame={startGame}
          onBack={backToDashboard}
          isStarting={startingGameRef.current}
        />
      </>
    );
  }

  if (step === "result") {
    const correctCount = questionScores.filter((score) => score > 0).length;
    const totalScore = questionScores.reduce((sum, score) => sum + score, 0);
    
    return (
      <GameResult
        correctCount={correctCount}
        total={totalQuestions}
        pointsEarned={totalScore}
        onBackHome={backToDashboard}
        onPlayAgain={restartGame}
        questionScores={questionScores}
        isStarting={startingGameRef.current}
      />
    );
  }

  // Playing view
  if (!currentQuestion) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] md:min-h-screen px-4">
        <p className="text-sm md:text-base text-muted-foreground">Loading question...</p>
      </div>
    );
  }
  
  // Adapt API question to UI format (with correctOption only after answer submission)
  const adaptedQuestion = adaptQuestion(currentQuestion, showFeedback ? lastCorrectOption || undefined : undefined);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentQuestion.gameAttemptId}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        <QuestionView
          question={adaptedQuestion}
          currentQuestion={currentSequence}
          totalQuestions={totalQuestions}
          score={questionScores.reduce((sum, score) => sum + score, 0)}
          timeLeft={Math.max(timeLeft, 0)}
          selectedIndex={selectedIndex}
          onAnswer={handleAnswer}
          onNext={handleNextAfterAnswer}
          isTimeout={selectedIndex === -1}
          isLastQuestion={!pendingQuestion} // True if no next question (game over)
          answeredQuestions={questionScores.map((score) => score > 0 ? 1 : 0)}
        />
      </motion.div>
    </AnimatePresence>
  );
}
