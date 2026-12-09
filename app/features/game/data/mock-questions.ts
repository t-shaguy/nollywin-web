export interface TriviaQuestion {
  id: string;
  question: string;
  options: [string, string, string, string]; // 4 options (A-D)
  correctIndex: number;
}

/**
 * ⚠️ MOCK DATA - FOR TYPE DEFINITIONS AND FALLBACK ONLY
 * 
 * This file defines the TriviaQuestion type and provides a minimal fallback dataset.
 * 
 * PRIMARY SOURCE: Questions come from the API via GET /game/attempts/start
 * This mock data should NEVER be used directly except as a last resort fallback
 * when the API is completely unavailable.
 */
export const MOCK_QUESTIONS: TriviaQuestion[] = [
  {
    id: "q1",
    question: "Which Nollywood movie is currently the highest-grossing film of all time?",
    options: ["The Wedding Party", "Omo Ghetto: The Saga", "Battle on Buka Street", "A Tribe Called Judah"],
    correctIndex: 3,
  },
  {
    id: "q2",
    question: "Who directed the critically acclaimed Nollywood film 'King of Boys' released in 2018?",
    options: ["Jade Osiberu", "Kunle Afolayan", "Kemi Adetiba", "EbonyLife Films"],
    correctIndex: 2,
  },
  {
    id: "q3",
    question: "What year did Nollywood become formally recognized as the world's second-largest film producer?",
    options: ["1987", "1992", "2001", "2009"],
    correctIndex: 3,
  },
];

export const GAME_CONFIG = {
  entryFeeTokens: 1,
  totalQuestions: 3,
};
