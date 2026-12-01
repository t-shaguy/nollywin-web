"use client";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.push("/")}
      className="h-11 min-h-[44px] w-11 min-w-[44px] rounded-full flex items-center justify-center hover:bg-secondary text-muted-foreground mb-4"
      aria-label="Go back"
    >
      <ArrowLeft size={18} />
    </button>
  );
}
