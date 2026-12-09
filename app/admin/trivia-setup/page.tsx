"use client";
import { useState } from "react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminCard } from "@/components/admin/admin-card";
import { DownloadMenu } from "@/components/admin/download-menu";
import { TriviaBulkUpload } from "@/components/admin/trivia-bulk-upload";
import { useIsChecker } from "@/hooks/use-is-checker";
import { ViewOnlyChip } from "@/components/admin/view-only-chip";
import { CheckCircle } from "lucide-react";

export default function TriviaSetupPage() {
  const isChecker = useIsChecker();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center gap-3">
        <AdminPageHeader title="Trivia Setup" />
        {isChecker && <ViewOnlyChip />}
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-muted/50 border border-border rounded p-3 sm:p-4 flex items-start gap-2 sm:gap-3">
          <CheckCircle size={16} className="sm:w-[18px] sm:h-[18px] shrink-0 mt-0.5 text-muted-foreground" />
          <div>
            <p className="text-xs sm:text-sm text-foreground">{successMessage}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Changes will take effect after approval by a checker.</p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/30 rounded p-3 sm:p-4 text-destructive text-xs sm:text-sm">
          {error}
        </div>
      )}

      {/* Bulk Upload Questions */}
      {!isChecker && <TriviaBulkUpload />}
    </div>
  );
}
