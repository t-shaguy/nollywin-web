/* eslint-disable react-hooks/set-state-in-effect */
"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { CheckCircle, ChevronRight, RefreshCw, XCircle, Paperclip, X as XIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DownloadMenu } from "@/components/admin/download-menu";
import { PrintView } from "@/components/admin/print-view";
import { ApprovalDetailDrawer } from "@/components/admin/approval-detail-drawer";
import { DropdownMenuSimple, type DropdownOption } from "@/components/ui/dropdown-menu-simple";
import { getReportConfig } from "@/lib/export/report-config";
import { useAdminAuthStore } from "@/store/admin-auth-store";
import { summarizeChangeRequest } from "@/lib/utils/change-request-summary";
import { getResourceTypeInfo, getStatusPillInfo } from "@/lib/utils/resource-type-mapper";
import { formatApprovalDateTime } from "@/lib/utils/format-approval-dates";
import { formatApprovalMessage } from "@/lib/utils/format-approval-message";
import { getActionLabel } from "@/lib/utils/action-label-mapper";
import {
  getChangeRequests,
  approveChangeRequest,
  rejectChangeRequest,
  type ChangeRequest,
} from "@/lib/api/admin";
import { ViewOnlyChip } from "@/components/admin/view-only-chip";

type StatusFilter = "PENDING" | "APPROVED" | "REJECTED" | "ALL";

export default function ChangeRequestsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // State
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [typeCounts, setTypeCounts] = useState<Map<string, number>>(new Map());
  const [showPrintView, setShowPrintView] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [newItemsCount, setNewItemsCount] = useState(0);
  const [showNewItemsPill, setShowNewItemsPill] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  const adminSession = useAdminAuthStore((s) => s.session);
  
  // Polling and visibility tracking
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isDrawerOpenRef = useRef(false);
  const inFlightRequestRef = useRef(false);
  const lastFetchedIdsRef = useRef<Set<string>>(new Set());

  // Detail drawer state - controlled by URL
  const crId = searchParams.get("cr");
  const selectedRequest = changeRequests.find((r) => r.id === crId) || null;
  
  // Track drawer open state
  useEffect(() => {
    isDrawerOpenRef.current = !!selectedRequest;
  }, [selectedRequest]);

  // Sync filters from URL on mount
  useEffect(() => {
    const urlStatus = searchParams.get("status");
    const urlType = searchParams.get("type");
    
    // Only set if different from current state to avoid cascading updates
    if (urlStatus && ["PENDING", "APPROVED", "REJECTED", "ALL"].includes(urlStatus) && urlStatus !== statusFilter) {
      setStatusFilter(urlStatus as StatusFilter);
    }
    
    if (urlType && urlType !== typeFilter) {
      setTypeFilter(urlType);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only on mount - searchParams changes are handled by user actions

  // Set page title with pending count
  useEffect(() => {
    const pendingCount = changeRequests.filter(r => r.status === "PENDING").length;
    if (pendingCount > 0) {
      document.title = `(${pendingCount}) Approvals | NollyWin Admin`;
    } else {
      document.title = "Approvals | NollyWin Admin";
    }
  }, [changeRequests]);

  // Auto-dismiss success message after 8 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 8000);
      
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // Role-based permissions
  const isChecker = adminSession?.role === "AUTH";
  const canApproveReject = isChecker;

  const isOwnRequest = (request: ChangeRequest): boolean => {
    if (!adminSession?.admin?.email) return false;
    const loggedInEmail = adminSession.admin.email.trim().toLowerCase();
    const proposedEmail = request.proposedByEmail.trim().toLowerCase();
    return loggedInEmail === proposedEmail;
  };

  // Load change requests with smart detection of new items
  const loadChangeRequests = useCallback(async (isBackgroundRefresh = false) => {
    // Prevent concurrent requests
    if (inFlightRequestRef.current) return;
    
    // Don't refresh if drawer is open (user is reading)
    if (isBackgroundRefresh && isDrawerOpenRef.current) return;
    
    try {
      inFlightRequestRef.current = true;
      
      if (!isBackgroundRefresh) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      
      setError(null);
      
      // Fetch with current filters (server-side filtering)
      const data = await getChangeRequests(
        statusFilter === "ALL" ? undefined : statusFilter,
        typeFilter === "ALL" ? undefined : typeFilter,
        undefined, // page - not implementing pagination UI yet, backend defaults to page 0
        200 // size - large enough to get all items
      );
      
      // On initial load, fetch type counts (unfiltered list)
      if (!isBackgroundRefresh && typeCounts.size === 0) {
        try {
          const allData = await getChangeRequests(undefined, undefined, undefined, 200);
          
          const counts = new Map<string, number>();
          allData.forEach(r => {
            if (r.resourceType) {
              counts.set(r.resourceType, (counts.get(r.resourceType) || 0) + 1);
            }
          });
          
          setTypeCounts(counts);
          
          // Log distinct types (dev only)
          if (process.env.NODE_ENV === 'development' && counts.size > 0) {
            console.log('[ChangeRequests] Distinct resourceType values found:', Array.from(counts.keys()).sort());
          }
        } catch (err) {
          console.warn('[ChangeRequests] Could not fetch type counts', err);
        }
      }
      
      // Detect new items (only during background refresh)
      if (isBackgroundRefresh && lastFetchedIdsRef.current.size > 0) {
        const currentIds = new Set(changeRequests.map(r => r.id));
        const newIds = data.filter(r => !currentIds.has(r.id));
        
        if (newIds.length > 0) {
          setNewItemsCount(newIds.length);
          setShowNewItemsPill(true);
          // Don't auto-update the list to avoid scroll jump
          return;
        }
      }
      
      setChangeRequests(data);
      lastFetchedIdsRef.current = new Set(data.map(r => r.id));
      setLastUpdated(new Date());
      setShowNewItemsPill(false);
      setNewItemsCount(0);
    } catch (err) {
      // Don't show console.error for 4xx
      if (err && typeof err === 'object' && 'status' in err) {
        const status = (err as Record<string, number>).status;
        if (status >= 400 && status < 500) {
          if (status === 401) {
            // Will be handled by auth guard
          }
        } else {
          console.error("Error loading change requests:", err);
        }
      } else {
        console.error("Error loading change requests:", err);
      }
      
      if (!isBackgroundRefresh) {
        setError(err instanceof Error ? err.message : "Failed to load change requests");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      inFlightRequestRef.current = false;
    }
  }, [changeRequests, statusFilter, typeFilter, typeCounts.size]);

  // Manual refresh
  const handleRefresh = useCallback(() => {
    loadChangeRequests(false);
  }, [loadChangeRequests]);

  // Show new items (user clicked pill)
  const handleShowNewItems = useCallback(async () => {
    setShowNewItemsPill(false);
    await loadChangeRequests(false);
  }, [loadChangeRequests]);

  // Initial load and reload when filters change
  useEffect(() => {
    // Use a flag to prevent double-loading on mount
    let mounted = true;
    
    if (mounted) {
      loadChangeRequests(false);
    }
    
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, typeFilter]); // loadChangeRequests is stable via useCallback

  // Auto-refresh: poll every 30s when tab is visible
  useEffect(() => {
    const startPolling = () => {
      if (pollIntervalRef.current) return;
      
      pollIntervalRef.current = setInterval(() => {
        if (document.visibilityState === 'visible') {
          loadChangeRequests(true);
        }
      }, 30000); // 30 seconds
    };

    const stopPolling = () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };

    // Start polling
    startPolling();

    // Refetch on window focus
    const handleFocus = () => {
      loadChangeRequests(true);
    };

    // Refetch on reconnect
    const handleOnline = () => {
      loadChangeRequests(true);
    };

    // Handle visibility change
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadChangeRequests(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopPolling();
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadChangeRequests]);

  // Format "Updated HH:MM" label (Lagos time)
  const formatLastUpdated = (): string => {
    if (!lastUpdated) return "";
    
    return new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Lagos",
    }).format(lastUpdated);
  };

  // Update URL and state when filters change
  const handleStatusFilterChange = (filter: StatusFilter) => {
    setStatusFilter(filter);
    updateURL(filter, typeFilter);
  };

  const handleTypeFilterChange = (value: string) => {
    setTypeFilter(value);
    updateURL(statusFilter, value);
  };

  const updateURL = (status: StatusFilter, type: string) => {
    const params = new URLSearchParams(searchParams.toString());
    
    // Status
    if (status === "PENDING") {
      params.delete("status");
    } else {
      params.set("status", status);
    }
    
    // Type
    if (type === "ALL") {
      params.delete("type");
    } else {
      params.set("type", type);
    }
    
    // Keep cr (detail drawer) if present
    const cr = searchParams.get("cr");
    if (cr) {
      params.set("cr", cr);
    }
    
    const newUrl = `/admin/change-requests${params.toString() ? `?${params}` : ''}`;
    router.push(newUrl);
  };

  // Build type dropdown options (sorted by count descending)
  const typeOptions: DropdownOption[] = [
    { value: "ALL", label: "All types" },
    ...Array.from(typeCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => {
        const info = getResourceTypeInfo(type);
        return {
          value: type,
          label: info.plural,
          count,
        };
      }),
  ];

  const handleApprove = async (request: ChangeRequest, note?: string) => {
    if (!canApproveReject) return;

    try {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      const response = await approveChangeRequest(request.id, note);

      const rawMessage = response.resultSummary || response.approvalNote || "Change request approved successfully";
      setSuccessMessage(formatApprovalMessage(rawMessage));

      // Remove from list
      setChangeRequests((prev) => prev.filter((r) => r.id !== request.id));

      // Close drawer
      router.push("/admin/change-requests");
      
      // Refetch to get updated list
      await loadChangeRequests(false);
    } catch (err) {
      console.error("Error approving change request:", err);

      const backendMessage = err instanceof Error ? err.message : "Failed to approve change request";

      if (backendMessage.includes("403") || backendMessage.includes("Forbidden")) {
        setError(
          "Access denied: Your admin account doesn't have CHECKER role permissions. Please contact your system administrator."
        );
      } else {
        setError(formatApprovalMessage(backendMessage));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (request: ChangeRequest, reason: string) => {
    if (!canApproveReject) return;

    try {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      const response = await rejectChangeRequest(request.id, reason);

      const rawMessage = `Change request rejected: ${response.rejectionReason || "Rejected"}`;
      setSuccessMessage(formatApprovalMessage(rawMessage));

      // Remove from list
      setChangeRequests((prev) => prev.filter((r) => r.id !== request.id));

      // Close drawer
      router.push("/admin/change-requests");
      
      // Refetch to get updated list
      await loadChangeRequests(false);
    } catch (err) {
      console.error("Error rejecting change request:", err);

      const backendMessage = err instanceof Error ? err.message : "Failed to reject change request";

      if (backendMessage.includes("403") || backendMessage.includes("Forbidden")) {
        setError(
          "Access denied: Your admin account doesn't have CHECKER role permissions. Please contact your system administrator."
        );
      } else {
        setError(formatApprovalMessage(backendMessage));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCardClick = (request: ChangeRequest) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("cr", request.id);
    router.push(`/admin/change-requests?${params.toString()}`);
  };

  const handleCloseDrawer = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("cr");
    router.push(`/admin/change-requests${params.toString() ? `?${params}` : ''}`);
  };

  if (loading && changeRequests.length === 0) {
    return (
      <div className="space-y-4 sm:space-y-5">
        <AdminPageHeader title="Approvals" description="Review and approve change requests" />
        <div className="py-8 flex items-center justify-center">
          <div className="text-muted-foreground text-xs">Loading approvals...</div>
        </div>
      </div>
    );
  }

  // Print view
  if (showPrintView) {
    const config = getReportConfig("change-requests");
    if (!config) return null;

    return (
      <PrintView
        title="Change Requests"
        filters={{
          Status: statusFilter === "ALL" ? "All" : statusFilter,
          Type: typeFilter === "ALL" ? "All types" : getResourceTypeInfo(typeFilter).plural,
        }}
        columns={config.columns}
        data={changeRequests}
        onClose={() => setShowPrintView(false)}
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header with Refresh and Download */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <AdminPageHeader title="Approvals" description="Review and approve change requests" />
          {!canApproveReject && <ViewOnlyChip />}
        </div>
        <div className="flex items-center gap-2">
          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="flex items-center gap-2 px-3 py-2 min-h-[44px] text-xs font-medium rounded-lg border border-border bg-card hover:bg-secondary/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Refresh list"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          
          <DownloadMenu
            endpoint="/admin/change-requests"
            filters={{
              ...(statusFilter !== "ALL" && { status: statusFilter }),
              ...(typeFilter !== "ALL" && { resourceType: typeFilter }),
            }}
            screenLabel="approvals"
          />
        </div>
      </div>
      
      {/* Last Updated Label */}
      {lastUpdated && !loading && (
        <div className="text-xs text-muted-foreground">
          Updated {formatLastUpdated()}
        </div>
      )}
      
      {/* New Items Pill */}
      {showNewItemsPill && newItemsCount > 0 && (
        <button
          onClick={handleShowNewItems}
          className="w-full sm:w-auto px-4 py-2 min-h-[44px] bg-primary/10 hover:bg-primary/20 border border-primary/30 rounded-lg text-primary text-xs font-medium transition-colors flex items-center justify-center gap-2"
        >
          <span>{newItemsCount} new {newItemsCount === 1 ? 'request' : 'requests'}, tap to show</span>
        </button>
      )}

      {/* Status Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as StatusFilter[]).map((filter) => (
          <button
            key={filter}
            onClick={() => handleStatusFilterChange(filter)}
            className={`px-3 py-1.5 min-h-[44px] rounded-lg text-xs font-medium transition-colors ${
              statusFilter === filter
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>
      
      {/* Type Filter Dropdown + Selected Chip */}
      {typeCounts.size > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenuSimple
            label="Type"
            options={typeOptions}
            value={typeFilter}
            onChange={handleTypeFilterChange}
            placeholder="All types"
          />
          
          {/* Show selected type as a removable chip */}
          {typeFilter !== "ALL" && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[44px] rounded-lg bg-primary/10 text-primary text-xs font-medium border border-primary/30">
              <span>{getResourceTypeInfo(typeFilter).plural}</span>
              <button
                onClick={() => handleTypeFilterChange("ALL")}
                className="hover:bg-primary/20 rounded p-0.5 transition-colors min-h-[24px] min-w-[24px] flex items-center justify-center"
                aria-label="Clear type filter"
              >
                <XIcon size={12} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div 
          className="bg-green-500/15 border border-green-500/30 rounded-xl p-4 flex items-start gap-3 text-green-700"
          role="status"
        >
          <CheckCircle size={18} className="shrink-0 mt-0.5 text-green-600" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium break-words">{successMessage}</p>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="shrink-0 text-green-600 hover:text-green-700 transition-colors min-h-[24px] min-w-[24px]"
            aria-label="Dismiss"
          >
            <XIcon size={16} />
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/15 border border-red-500/30 rounded-xl p-4 flex items-start gap-3 text-red-700">
          <XCircle size={18} className="shrink-0 mt-0.5 text-red-600" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium break-words">{error}</p>
          </div>
          <button
            onClick={() => setError(null)}
            className="shrink-0 text-red-600 hover:text-red-700 transition-colors min-h-[24px] min-w-[24px]"
            aria-label="Dismiss"
          >
            <XIcon size={16} />
          </button>
        </div>
      )}

      {/* Preview Cards */}
      {changeRequests.length === 0 && !loading ? (
        <div className="py-12 text-center">
          <div className="text-muted-foreground text-sm">
            {typeFilter !== "ALL" 
              ? `No ${statusFilter.toLowerCase()} ${getResourceTypeInfo(typeFilter).plural.toLowerCase()}`
              : statusFilter === "ALL" 
                ? "No change requests" 
                : `No ${statusFilter.toLowerCase()} requests`
            }
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:gap-4">
          {changeRequests.map((request) => {
            const summary = summarizeChangeRequest(request);
            const typeInfo = getResourceTypeInfo(request.resourceType);
            const statusInfo = getStatusPillInfo(request.status);
            const TypeIcon = typeInfo.icon;
            const StatusIcon = statusInfo.icon;
            const formattedDateTime = formatApprovalDateTime(request.createdAt);
            
            // Build facts line with action label (prioritize action over HTTP method)
            const facts: string[] = [];
            if (request.action) {
              facts.push(getActionLabel(request.action));
            }
            if (request.httpMethod) {
              facts.push(request.httpMethod);
            }
            const factsLine = facts.slice(0, 3).join(' · ');

            return (
              <button
                key={request.id}
                onClick={() => handleCardClick(request)}
                className="w-full bg-card border border-border rounded-xl p-4 hover:bg-secondary/30 hover:border-primary/50 transition-all text-left flex items-start gap-4 group min-h-[44px]"
              >
                {/* Type Icon in Tinted Square */}
                <div className={`shrink-0 w-10 h-10 rounded-lg ${typeInfo.colorClass} flex items-center justify-center`}>
                  <TypeIcon size={20} className={typeInfo.iconColorClass} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 space-y-2">
                  {/* Headline */}
                  <div className="font-medium text-sm leading-tight break-words">
                    {summary}
                  </div>
                  
                  {/* Facts Line */}
                  {factsLine && (
                    <div className="text-xs text-muted-foreground">
                      {factsLine}
                    </div>
                  )}
                  
                  {/* Proposed by + Date */}
                  <div className="text-xs text-muted-foreground break-words">
                    Proposed by {request.proposedByEmail} · {formattedDateTime}
                  </div>
                </div>

                {/* Right Side: Status, Tags, Chevron */}
                <div className="shrink-0 flex flex-col items-end gap-2">
                  {/* Status Pill with Icon */}
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${statusInfo.colorClass} ${statusInfo.textColorClass} text-xs font-medium`}>
                    <StatusIcon size={12} className={statusInfo.iconColorClass} />
                    <span>{statusInfo.label}</span>
                  </div>
                  
                  {/* Financial/Standard Tag */}
                  <div className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    request.financial 
                      ? 'bg-purple-500/15 text-purple-700' 
                      : 'bg-gray-500/15 text-gray-700'
                  }`}>
                    {request.financial ? 'Financial' : 'Standard'}
                  </div>
                  
                  {/* File Indicator */}
                  {request.hasFile && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs">
                      <Paperclip size={10} />
                      <span>File</span>
                    </div>
                  )}
                  
                  {/* Chevron */}
                  <ChevronRight
                    size={18}
                    className="text-muted-foreground group-hover:text-primary transition-colors"
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail Drawer */}
      <ApprovalDetailDrawer
        open={!!selectedRequest}
        onClose={handleCloseDrawer}
        request={selectedRequest}
        submitting={submitting}
        onApprove={handleApprove}
        onReject={handleReject}
        canApproveReject={canApproveReject}
        isOwnRequest={selectedRequest ? isOwnRequest(selectedRequest) : false}
      />
    </div>
  );
}
