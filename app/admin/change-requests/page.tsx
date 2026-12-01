"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { CheckCircle, ChevronRight, Calendar, User, RefreshCw, Clock, XCircle, Paperclip } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DownloadMenu } from "@/components/admin/download-menu";
import { PrintView } from "@/components/admin/print-view";
import { ApprovalDetailDrawer } from "@/components/admin/approval-detail-drawer";
import { getReportConfig } from "@/lib/export/report-config";
import { useAdminAuthStore } from "@/store/admin-auth-store";
import { summarizeChangeRequest } from "@/lib/utils/change-request-summary";
import { getResourceTypeInfo, getStatusPillInfo } from "@/lib/utils/resource-type-mapper";
import { formatApprovalDateTime } from "@/lib/utils/format-approval-dates";
import { formatApprovalMessage } from "@/lib/utils/format-approval-message";
import {
  getChangeRequests,
  approveChangeRequest,
  rejectChangeRequest,
  type ChangeRequest,
} from "@/lib/api/admin";

type StatusFilter = "PENDING" | "APPROVED" | "REJECTED" | "ALL";
type TypeFilter = string; // Dynamic from API data

export default function ChangeRequestsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [allRequests, setAllRequests] = useState<ChangeRequest[]>([]); // Unfiltered for type detection
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [availableTypes, setAvailableTypes] = useState<string[]>([]);
  const [showPrintView, setShowPrintView] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [newItemsCount, setNewItemsCount] = useState(0);
  const [showNewItemsPill, setShowNewItemsPill] = useState(false);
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

  // Set page title with pending count
  useEffect(() => {
    const pendingCount = changeRequests.filter(r => r.status === "PENDING").length;
    if (pendingCount > 0) {
      document.title = `(${pendingCount}) Approvals | NollyWin Admin`;
    } else {
      document.title = "Approvals | NollyWin Admin";
    }
  }, [changeRequests]);

  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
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
      
      // Fetch by current status filter
      const data = await getChangeRequests(statusFilter === "ALL" ? undefined : statusFilter);
      
      // Store unfiltered for type detection (fetch all if needed)
      if (!isBackgroundRefresh && allRequests.length === 0) {
        try {
          // Fetch unfiltered to get all distinct types
          const allData = await getChangeRequests(undefined);
          setAllRequests(allData);
          
          // Extract distinct resourceType values
          const types = new Set<string>();
          allData.forEach(r => {
            if (r.resourceType) {
              types.add(r.resourceType);
            }
          });
          
          const distinctTypes = Array.from(types).sort();
          setAvailableTypes(distinctTypes);
          
          // Log distinct types (dev only, once)
          if (process.env.NODE_ENV === 'development' && distinctTypes.length > 0) {
            console.log('[ChangeRequests] Distinct resourceType values found:', distinctTypes);
          }
        } catch (err) {
          // Don't fail the whole load if this fails
          console.warn('[ChangeRequests] Could not fetch types for filter', err);
        }
      }
      
      // Detect new items
      if (isBackgroundRefresh && lastFetchedIdsRef.current.size > 0) {
        const currentIds = new Set(changeRequests.map(r => r.id));
        const newIds = data.filter(r => !currentIds.has(r.id));
        
        if (newIds.length > 0) {
          setNewItemsCount(newIds.length);
          setShowNewItemsPill(true);
          // Don't auto-update the list to avoid scroll jump
          // User will click the pill to show new items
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
        const status = (err as any).status;
        if (status >= 400 && status < 500) {
          // Silently handle 4xx errors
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
  }, [changeRequests, statusFilter, allRequests.length]);

  // Manual refresh
  const handleRefresh = useCallback(() => {
    loadChangeRequests(false);
  }, [loadChangeRequests]);

  // Show new items (user clicked pill)
  const handleShowNewItems = useCallback(async () => {
    setShowNewItemsPill(false);
    await loadChangeRequests(false);
  }, [loadChangeRequests]);

  // Initial load
  useEffect(() => {
    loadChangeRequests(false);
  }, []);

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

  // Format "Updated HH:MM" label
  const formatLastUpdated = (): string => {
    if (!lastUpdated) return "";
    
    return new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Lagos",
    }).format(lastUpdated);
  };

  // Filter by status and type
  const filteredRequests = changeRequests.filter((r) => {
    // Type filter
    if (typeFilter !== "ALL" && r.resourceType !== typeFilter) {
      return false;
    }
    return true;
  });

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
    } catch (err: any) {
      console.error("Error approving change request:", err);

      const backendMessage = err?.message || err?.error || "Failed to approve change request";

      if (err?.status === 403 || backendMessage.includes("403") || backendMessage.includes("Forbidden")) {
        setError(
          "Access denied: Your admin account doesn't have CHECKER role permissions. Please contact your system administrator."
        );
      } else if (err?.status >= 400 && err?.status < 500) {
        setError(backendMessage);
      } else {
        setError(backendMessage);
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
    } catch (err: any) {
      console.error("Error rejecting change request:", err);

      const backendMessage = err?.message || err?.error || "Failed to reject change request";

      if (err?.status === 403 || backendMessage.includes("403") || backendMessage.includes("Forbidden")) {
        setError(
          "Access denied: Your admin account doesn't have CHECKER role permissions. Please contact your system administrator."
        );
      } else if (err?.status >= 400 && err?.status < 500) {
        setError(backendMessage);
      } else {
        setError(backendMessage);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCardClick = (request: ChangeRequest) => {
    router.push(`/admin/change-requests?cr=${request.id}`);
  };

  const handleCloseDrawer = () => {
    router.push("/admin/change-requests");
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
          Status: "PENDING",
          Type: statusFilter === "ALL" ? "All" : statusFilter,
        }}
        columns={config.columns}
        data={changeRequests}
        onClose={() => setShowPrintView(false)}
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-start justify-between gap-4">
        <AdminPageHeader title="Approvals" description="Review and approve change requests" />
        <div className="flex items-center gap-2">
          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-secondary/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Refresh list"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          
          <DownloadMenu
            reportKey="change-requests"
            filters={{ status: "PENDING" }}
            onPrintClick={() => setShowPrintView(true)}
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
          className="w-full sm:w-auto px-4 py-2 bg-primary/10 hover:bg-primary/20 border border-primary/30 rounded-lg text-primary text-xs font-medium transition-colors flex items-center justify-center gap-2"
        >
          <span>{newItemsCount} new {newItemsCount === 1 ? 'request' : 'requests'}, tap to show</span>
        </button>
      )}

      {/* Status Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as StatusFilter[]).map((filter) => (
          <button
            key={filter}
            onClick={() => setStatusFilter(filter)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              statusFilter === filter
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
          >
            {filter === "ALL" ? "All" : filter.charAt(0) + filter.slice(1).toLowerCase()}
          </button>
        ))}
      </div>
      
      {/* Type Filter Chips (Dynamic from API) */}
      {availableTypes.length > 0 && (
        <div className="flex flex-wrap gap-2 overflow-x-auto">
          <button
            onClick={() => setTypeFilter("ALL")}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              typeFilter === "ALL"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            All Types
          </button>
          {availableTypes.map((type) => {
            const typeInfo = getResourceTypeInfo(type);
            return (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === type
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {typeInfo.label}
              </button>
            );
          })}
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
            <p className="text-sm font-medium">{successMessage}</p>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="shrink-0 text-green-600 hover:text-green-700 transition-colors"
            aria-label="Dismiss"
          >
            <XCircle size={16} />
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/15 border border-red-500/30 rounded-xl p-4 flex items-start gap-3 text-red-700">
          <XCircle size={18} className="shrink-0 mt-0.5 text-red-600" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button
            onClick={() => setError(null)}
            className="shrink-0 text-red-600 hover:text-red-700 transition-colors"
            aria-label="Dismiss"
          >
            <XCircle size={16} />
          </button>
        </div>
      )}

      {/* Preview Cards */}
      {filteredRequests.length === 0 && !loading ? (
        <div className="py-12 text-center">
          <div className="text-muted-foreground text-sm">
            {statusFilter === "ALL" ? "No pending approvals" : `No pending ${statusFilter.toLowerCase()}s`}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:gap-4">
          {filteredRequests.map((request) => {
            const summary = summarizeChangeRequest(request);
            const typeInfo = getResourceTypeInfo(request.resourceType);
            const statusInfo = getStatusPillInfo(request.status);
            const TypeIcon = typeInfo.icon;
            const StatusIcon = statusInfo.icon;
            const formattedDateTime = formatApprovalDateTime(request.createdAt);
            
            // Build facts line (up to 3 facts joined by " · ")
            const facts: string[] = [];
            if (request.httpMethod) {
              facts.push(request.httpMethod);
            }
            if (request.action) {
              facts.push(request.action);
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
                  <div className="font-medium text-sm leading-tight">
                    {summary}
                  </div>
                  
                  {/* Facts Line */}
                  {factsLine && (
                    <div className="text-xs text-muted-foreground">
                      {factsLine}
                    </div>
                  )}
                  
                  {/* Proposed by + Date */}
                  <div className="text-xs text-muted-foreground">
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
                      ? 'bg-amber-500/15 text-amber-700' 
                      : 'bg-blue-500/15 text-blue-700'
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
                    className="text-muted-foreground group-hover:text-primary transition-colors mt-auto"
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
