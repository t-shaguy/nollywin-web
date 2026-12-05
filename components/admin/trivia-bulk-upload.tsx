"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload, Download, CheckCircle, AlertCircle, Copy, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bulkUploadTriviaQuestions, downloadTriviaQuestionsTemplate, type BulkUploadSuccessResponse, type BulkUploadErrorResponse } from "@/lib/api/admin";
import { useAdminToast } from "@/components/admin/toast";

type UploadState = "idle" | "uploading" | "success" | "error";

export function TriviaBulkUpload() {
  const router = useRouter();
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [successData, setSuccessData] = useState<BulkUploadSuccessResponse | null>(null);
  const [errorData, setErrorData] = useState<BulkUploadErrorResponse | null>(null);
  const [showSkipped, setShowSkipped] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useAdminToast();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isValid = file.name.endsWith(".xlsx") || file.name.endsWith(".csv");
    if (!isValid) {
      toast.error("Please select an Excel (.xlsx) or CSV file");
      return;
    }

    setSelectedFile(file);
    setUploadState("idle");
    setSuccessData(null);
    setErrorData(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setUploadState("uploading");
      const response = await bulkUploadTriviaQuestions(selectedFile);
      setSuccessData(response);
      setUploadState("success");
    } catch (error) {
      console.error("Bulk upload error:", error);
      
      // Try to parse error response
      if (error instanceof Error) {
        try {
          const errorJson = JSON.parse(error.message);
          if (errorJson.message && errorJson.errors) {
            setErrorData(errorJson as BulkUploadErrorResponse);
          } else {
            setErrorData({ message: error.message, errors: [] });
          }
        } catch {
          setErrorData({ message: error.message, errors: [] });
        }
      } else {
        setErrorData({ message: "Upload failed. Please try again.", errors: [] });
      }
      setUploadState("error");
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      await downloadTriviaQuestionsTemplate();
    } catch {
      toast.error("Failed to download template");
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setUploadState("idle");
    setSuccessData(null);
    setErrorData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const copyErrors = () => {
    if (!errorData?.errors.length) return;
    const text = errorData.errors.join("\n");
    navigator.clipboard.writeText(text);
    toast.success("Errors copied to clipboard");
  };

  const goToApprovals = () => {
    router.push("/admin/change-requests");
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="bg-card border border-border rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Bulk Upload Questions</h3>
        <button
          onClick={handleDownloadTemplate}
          className="flex items-center gap-2 text-xs text-primary hover:underline"
        >
          <Download size={14} />
          Download template
        </button>
      </div>

      <p className="text-xs text-muted-foreground">
        Use the team template. One sheet only. Stages and category are set automatically.
      </p>

      {/* File Input */}
      {uploadState === "idle" && (
        <div className="space-y-3">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-secondary/50 transition-colors"
          >
            <Upload size={32} className="mx-auto text-muted-foreground mb-2" />
            <p className="text-sm font-medium mb-1">
              {selectedFile ? selectedFile.name : "Click to select file"}
            </p>
            {selectedFile && (
              <p className="text-xs text-muted-foreground">
                {formatFileSize(selectedFile.size)}
              </p>
            )}
            {!selectedFile && (
              <p className="text-xs text-muted-foreground">
                Excel (.xlsx) or CSV accepted
              </p>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            onClick={handleUpload}
            disabled={!selectedFile}
            className="w-full"
          >
            Upload
          </Button>
        </div>
      )}

      {/* Uploading State */}
      {uploadState === "uploading" && (
        <div className="bg-secondary/30 rounded-lg p-6 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
          <p className="text-sm font-medium">Uploading...</p>
        </div>
      )}

      {/* Success State (202) */}
      {uploadState === "success" && successData && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle size={20} className="text-green-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-semibold text-sm text-green-600 mb-1">Waiting for a checker</h4>
              <p className="text-sm text-foreground">
                {successData.preview.toCreate} question{successData.preview.toCreate !== 1 ? "s" : ""} will be added
              </p>
            </div>
          </div>

          {/* Stage breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(successData.preview.byStage).map(([stage, count]) => (
              <div key={stage} className="bg-card border border-border rounded p-2">
                <div className="text-xs text-muted-foreground">{stage}</div>
                <div className="text-sm font-semibold">{count}</div>
              </div>
            ))}
          </div>

          {/* Metadata */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>Category: {successData.preview.category}</p>
            <p>Rows read: {successData.preview.rowsRead}</p>
            {successData.preview.duplicatesInFile > 0 && (
              <p>{successData.preview.duplicatesInFile} duplicate{successData.preview.duplicatesInFile !== 1 ? "s" : ""} skipped in the file</p>
            )}
            {successData.preview.alreadyInSystem > 0 && (
              <p>{successData.preview.alreadyInSystem} already in the system</p>
            )}
          </div>

          {/* Skipped items */}
          {successData.preview.skipped && successData.preview.skipped.length > 0 && (
            <div className="border-t border-border pt-3">
              <button
                onClick={() => setShowSkipped(!showSkipped)}
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {showSkipped ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                Skipped items ({successData.preview.skipped.length})
              </button>
              {showSkipped && (
                <div className="mt-2 max-h-40 overflow-y-auto text-xs text-muted-foreground space-y-1">
                  {successData.preview.skipped.map((item, idx) => (
                    <div key={idx} className="pl-4">• {item}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button onClick={goToApprovals} variant="gradient" size="sm" className="flex-1">
              Go to Approvals
            </Button>
            <Button onClick={handleReset} variant="outline" size="sm" className="flex-1">
              Upload another file
            </Button>
          </div>
        </div>
      )}

      {/* Error State (400) */}
      {uploadState === "error" && errorData && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 space-y-3">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="text-destructive shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-semibold text-sm text-destructive mb-1">{errorData.message}</h4>
              <p className="text-xs text-muted-foreground">Nothing was saved. Fix the file and upload again.</p>
            </div>
          </div>

          {/* Errors list */}
          {errorData.errors && errorData.errors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium">Errors:</p>
                <button
                  onClick={copyErrors}
                  className="flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  <Copy size={12} />
                  Copy errors
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto bg-card border border-border rounded p-3 space-y-1">
                {errorData.errors.map((error, idx) => (
                  <div key={idx} className="text-xs text-destructive font-mono">
                    {error}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Preview counts if present */}
          {errorData.preview && (
            <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t border-border">
              <p>Rows read: {errorData.preview.rowsRead}</p>
              <p>Would have created: {errorData.preview.toCreate}</p>
            </div>
          )}

          <Button onClick={handleReset} variant="outline" size="sm" className="w-full">
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
