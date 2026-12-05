"use client";

import { Eye } from "lucide-react";

export function ViewOnlyChip() {
  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted border border-border text-muted-foreground text-xs font-medium">
      <Eye size={12} className="shrink-0" />
      <span>View only</span>
    </div>
  );
}
