"use client";
import { useState, useRef, useEffect } from "react";
import { Download, FileSpreadsheet, FileText, Printer, Loader2 } from "lucide-react";
import { downloadReport, type DownloadFormat } from "@/lib/api/download-report";
import { useAdminToast } from "@/components/admin/toast";

export interface DownloadMenuProps {
  /**
   * API endpoint path (e.g., "/admin/reports/income/payments")
   */
  endpoint: string;
  
  /**
   * Current filters to send with the download request
   */
  filters: Record<string, string | number | boolean | undefined>;
  
  /**
   * Screen label for fallback file name
   */
  screenLabel: string;
  
  /**
   * Optional disabled reason (shows in tooltip)
   */
  disabledReason?: string;
  
  /**
   * Optional: callback when download completes
   */
  onDownloadComplete?: () => void;
}

export function DownloadMenu({
  endpoint,
  filters,
  screenLabel,
  disabledReason,
  onDownloadComplete,
}: DownloadMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const toast = useAdminToast();
  
  const isDisabled = !!disabledReason || downloading;
  
  // Close menu on outside click
  useEffect(() => {
    if (!isOpen) return;
    
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);
  
  // Close menu on Escape
  useEffect(() => {
    if (!isOpen) return;
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };
    
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen]);
  
  const handleDownload = async (format: DownloadFormat) => {
    setIsOpen(false);
    setDownloading(true);
    
    try {
      const result = await downloadReport({
        path: endpoint,
        params: filters,
        format,
      });
      
      if (result.truncated) {
        toast.warning(
          "The file was cut at 100,000 rows. Narrow the filters to get everything."
        );
      } else {
        const rowText = result.rows === 1 ? "1 row" : `${result.rows.toLocaleString()} rows`;
        toast.success(`Downloaded ${rowText}`, result.fileName);
      }
      
      onDownloadComplete?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Download failed";
      toast.error(message);
    } finally {
      setDownloading(false);
    }
  };
  
  return (
    <div className="relative">
      {/* Download Button */}
      <button
        ref={buttonRef}
        onClick={() => !isDisabled && setIsOpen(!isOpen)}
        disabled={isDisabled}
        className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] text-xs font-medium rounded-lg border border-border bg-card hover:bg-secondary/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        title={disabledReason || "Download report"}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        {downloading ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Download size={14} />
        )}
        <span className="hidden sm:inline">Download</span>
      </button>
      
      {/* Dropdown Menu (desktop) / Bottom Sheet (mobile) */}
      {isOpen && !downloading && (
        <>
          {/* Overlay for mobile */}
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Menu */}
          <div
            ref={menuRef}
            className="fixed bottom-0 left-0 right-0 md:absolute md:bottom-auto md:left-auto md:right-0 md:top-full md:mt-1 w-full md:w-80 bg-popover border border-border rounded-t-2xl md:rounded-lg shadow-lg z-50"
            role="menu"
          >
            {/* Mobile handle */}
            <div className="md:hidden flex justify-center py-2">
              <div className="w-12 h-1 bg-muted-foreground/30 rounded-full" />
            </div>
            
            <div className="p-2">
              {/* CSV Option */}
              <button
                onClick={() => handleDownload('csv')}
                className="w-full flex items-start gap-3 px-3 py-3 min-h-[44px] rounded-lg hover:bg-accent transition-colors text-left"
                role="menuitem"
              >
                <FileText size={20} className="shrink-0 mt-0.5 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">CSV</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    CSV holds the main list only. Excel and PDF also include the summary tabs.
                  </div>
                </div>
              </button>
              
              {/* Excel Option */}
              <button
                onClick={() => handleDownload('xlsx')}
                className="w-full flex items-start gap-3 px-3 py-3 min-h-[44px] rounded-lg hover:bg-accent transition-colors text-left"
                role="menuitem"
              >
                <FileSpreadsheet size={20} className="shrink-0 mt-0.5 text-green-600" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">Excel (.xlsx)</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Full report with all data and summary tabs
                  </div>
                </div>
              </button>
              
              {/* PDF Option */}
              <button
                onClick={() => handleDownload('pdf')}
                className="w-full flex items-start gap-3 px-3 py-3 min-h-[44px] rounded-lg hover:bg-accent transition-colors text-left"
                role="menuitem"
              >
                <Printer size={20} className="shrink-0 mt-0.5 text-red-600" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">PDF</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    PDF is a printable report. Long text is cut with '...'. Use Excel or CSV when you need every character.
                  </div>
                </div>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
