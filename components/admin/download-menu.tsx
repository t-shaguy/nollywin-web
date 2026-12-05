"use client";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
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

  /**
   * Optional sections for multi-section menus (e.g., Subscriptions list + Summary)
   */
  sections?: Array<{
    label: string;
    endpoint: string;
    screenLabel: string;
  }>;
}

export function DownloadMenu({
  endpoint,
  filters,
  disabledReason,
  onDownloadComplete,
  sections,
}: DownloadMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });
  const [isMobile, setIsMobile] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const toast = useAdminToast();
  
  const isDisabled = !!disabledReason || downloading;

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Update menu position when opened
  useEffect(() => {
    if (!isOpen || !buttonRef.current || isMobile) return;

    const updatePosition = () => {
      const button = buttonRef.current;
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const menuWidth = 320;
      const viewportWidth = window.innerWidth;
      
      // Position below button
      const top = rect.bottom + 4;
      let right = viewportWidth - rect.right;

      // If menu would overflow left, align to button's left instead
      if (rect.right - menuWidth < 0) {
        right = viewportWidth - rect.left - menuWidth;
      }

      // Keep menu on screen
      if (right < 8) right = 8;

      setMenuPosition({ top, right });
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);

    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, isMobile]);
  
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
  
  const handleDownload = async (format: DownloadFormat, customEndpoint?: string) => {
    setIsOpen(false);
    setDownloading(true);
    
    try {
      const result = await downloadReport({
        path: customEndpoint || endpoint,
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

  const renderFormatButtons = (sectionEndpoint: string) => (
    <>
      {/* CSV Option */}
      <button
        onClick={() => handleDownload('csv', sectionEndpoint)}
        className="w-full flex items-start gap-3 px-3 py-3 min-h-[44px] rounded-lg hover:bg-accent transition-colors text-left"
        role="menuitem"
      >
        <FileText size={20} className="shrink-0 mt-0.5 text-muted-foreground" />
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm">CSV</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Comma-separated values for spreadsheets
          </div>
        </div>
      </button>
      
      {/* Excel Option */}
      <button
        onClick={() => handleDownload('xlsx', sectionEndpoint)}
        className="w-full flex items-start gap-3 px-3 py-3 min-h-[44px] rounded-lg hover:bg-accent transition-colors text-left"
        role="menuitem"
      >
        <FileSpreadsheet size={20} className="shrink-0 mt-0.5 text-green-600" />
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm">Excel (.xlsx)</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Full report with formatting
          </div>
        </div>
      </button>
      
      {/* PDF Option */}
      <button
        onClick={() => handleDownload('pdf', sectionEndpoint)}
        className="w-full flex items-start gap-3 px-3 py-3 min-h-[44px] rounded-lg hover:bg-accent transition-colors text-left"
        role="menuitem"
      >
        <Printer size={20} className="shrink-0 mt-0.5 text-red-600" />
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm">PDF</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Printable report
          </div>
        </div>
      </button>
    </>
  );

  const menuContent = (
    <>
      {/* Overlay for mobile */}
      {isMobile && (
        <div
          className="fixed inset-0 bg-black/50 z-[100]"
          onClick={() => setIsOpen(false)}
        />
      )}
      
      {/* Menu */}
      <div
        ref={menuRef}
        style={
          isMobile
            ? undefined
            : {
                position: "fixed",
                top: `${menuPosition.top}px`,
                right: `${menuPosition.right}px`,
                minWidth: "320px",
                maxWidth: "90vw",
              }
        }
        className={
          isMobile
            ? "fixed bottom-0 left-0 right-0 w-full bg-popover border-t border-border rounded-t-2xl shadow-lg z-[101]"
            : "bg-popover border border-border rounded-lg shadow-lg z-[100]"
        }
        role="menu"
      >
        {/* Mobile handle */}
        {isMobile && (
          <div className="flex justify-center py-2">
            <div className="w-12 h-1 bg-muted-foreground/30 rounded-full" />
          </div>
        )}
        
        <div className="p-2 max-h-[80vh] overflow-y-auto">
          {sections && sections.length > 0 ? (
            // Multi-section menu
            sections.map((section, idx) => (
              <div key={idx}>
                {idx > 0 && <div className="h-px bg-border my-2" />}
                <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {section.label}
                </div>
                {renderFormatButtons(section.endpoint)}
              </div>
            ))
          ) : (
            // Single-section menu
            renderFormatButtons(endpoint)
          )}
        </div>
      </div>
    </>
  );
  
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
        <span>Download</span>
      </button>
      
      {/* Render menu in portal (desktop) or directly (mobile) */}
      {isOpen && !downloading && (
        typeof window !== "undefined" ? createPortal(menuContent, document.body) : null
      )}
    </div>
  );
}
