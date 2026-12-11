"use client";
import { TriviaFlow } from "../../features/game/presentation/trivia-flow";

export default function GamePage() {
  // Always render TriviaFlow - it handles its own subscription gates
  return <TriviaFlow />;
}
