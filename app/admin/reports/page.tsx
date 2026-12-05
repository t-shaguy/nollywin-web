"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileBarChart2, Calendar, Filter, Gift, CreditCard, Smartphone, Users, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DownloadMenu } from "@/components/admin/download-menu";
import { PrintView } from "@/components/admin/print-view";
import { getReportConfig } from "@/lib/export/report-config";
import { DrawsReport } from "@/components/admin/reports/draws-report";
import { MoneyReceivedReport } from "@/components/admin/reports/money-received-report";
import {
  DataTableContainer,
  DataTableHeader,
  DataTableBody,
  DataTableRow,
  DataTableHead,
  DataTableCell,
  DataTableCellStack,
  DataTableEmpty,
  DataTableSkeleton,
} from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate, formatDateTime, getDatePresets, getStartOfDayUTC, getEndOfDayUTC } from "@/lib/utils/date-format";
import {
  getSubscriptionReportSummary,
  getSubscriptionReport,
  getPackages,
  type SubscriptionReportSummary,
  type SubscriptionPackage,
} from "@/lib/api/admin";

type ReportTab = "subscriptions" | "draws" | "income";

interface SubscriptionEntry {
  id: string;
  subscriberName: string;
  email: string;
  phoneNumber: string;
  packageName: string;
  amount: number;
  status: "ACTIVE" | "EXPIRED" | "PENDING_PAYMENT";
  startsAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

interface SubscriptionReportResponse {
  entries: SubscriptionEntry[];
  page: number;
  size: number;
  total: number;
}

export default function ReportsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<ReportTab>("subscriptions");
  
  // Subscription report state
  const [summary, setSummary] = useState<SubscriptionReportSummary | null>(null);
  const [subscriptionData, setSubscriptionData] = useState<SubscriptionReportResponse | null>(null);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subscriptionPage, setSubscriptionPage] = useState(0);
  const subscriptionPageSize = 50;
  
  // Subscription filters
  const [subscriptionFilters, setSubscriptionFilters] = useState({
    from: searchParams.get("from") || "",
    to: searchParams.get("to") || "",
    search: searchParams.get("search") || "",
    packageId: searchParams.get("packageId") || "",
    status: searchParams.get("status") || "",
  });

  // Load packages on mount
  useEffect(() => {
    async function loadPackages() {
      try {
        const data = await getPackages();
        setPackages(data);
      } catch (err) {
        console.error("Error loading packages:", err);
      }
    }
    loadPackages();
  }, []);

  // Load subscription report
  const loadSubscriptionReport = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Validate from/to before sending
      if (subscriptionFilters.from && subscriptionFilters.to) {
        const from = new Date(subscriptionFilters.from);
        const to = new Date(subscriptionFilters.to);
        if (from > to) {
          setError("'From' date must be on or before 'To' date");
          setLoading(false);
          return;
        }
      }
      
      // Build filters - dates are already in UTC ISO format from getDatePresets()
      const apiFilters: Record<string, string> = {
        page: subscriptionPage.toString(),
        size: subscriptionPageSize.toString(),
      };
      
      if (subscriptionFilters.from) apiFilters.from = subscriptionFilters.from;
      if (subscriptionFilters.to) apiFilters.to = subscriptionFilters.to;
      if (subscriptionFilters.search) apiFilters.search = subscriptionFilters.search;
      if (subscriptionFilters.packageId) apiFilters.packageId = subscriptionFilters.packageId;
      if (subscriptionFilters.status) apiFilters.status = subscriptionFilters.status;
      
      const [summaryData, reportData] = await Promise.all([
        getSubscriptionReportSummary({
          from: subscriptionFilters.from || undefined,
          to: subscriptionFilters.to || undefined,
        }),
        getSubscriptionReport(apiFilters as any),
      ]);
      
      setSummary(summaryData);
      setSubscriptionData(reportData as SubscriptionReportResponse);
    } catch (err) {
      console.error("Error loading subscription report:", err);
      // Show backend message if available, otherwise generic error
      const errorMessage = err instanceof Error ? err.message : "Failed to load subscription report";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Apply subscription filters
  const applySubscriptionFilters = () => {
    // Validation happens in loadSubscriptionReport
    
    // Update URL
    const params = new URLSearchParams();
    if (subscriptionFilters.from) params.set("from", subscriptionFilters.from);
    if (subscriptionFilters.to) params.set("to", subscriptionFilters.to);
    if (subscriptionFilters.search) params.set("search", subscriptionFilters.search);
    if (subscriptionFilters.packageId) params.set("packageId", subscriptionFilters.packageId);
    if (subscriptionFilters.status) params.set("status", subscriptionFilters.status);
    
    router.push(`/admin/reports?${params.toString()}`);
    
    setSubscriptionPage(0);
    loadSubscriptionReport();
  };

  // Clear subscription filters
  const clearSubscriptionFilters = () => {
    setSubscriptionFilters({
      from: "",
      to: "",
      search: "",
      packageId: "",
      status: "",
    });
    router.push("/admin/reports");
    setSubscriptionPage(0);
  };

  // Apply date preset
  const applyDatePreset = (preset: "today" | "last7Days" | "thisMonth" | "allTime") => {
    const presets = getDatePresets();
    const selected = presets[preset];
    setSubscriptionFilters({
      ...subscriptionFilters,
      from: selected.from || "",
      to: selected.to || "",
    });
  };

  // Load on mount and when filters change
  useEffect(() => {
    if (activeTab === "subscriptions") {
      loadSubscriptionReport();
    }
  }, [subscriptionPage, activeTab]);

  // Remove old subscription list loading
  // useEffect(() => {
  //   async function loadSummary() { ... }
  //   async function checkListEndpoint() { ... }
  //   loadSummary();
  //   checkListEndpoint();
  // }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <AdminPageHeader 
            title="Reports" 
            description="View platform analytics and reports" 
          />
        </div>
        <div className="bg-card border border-border rounded p-12 flex items-center justify-center">
          <div className="text-muted-foreground text-sm">Loading reports...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <AdminPageHeader 
          title="Reports" 
          description="View platform analytics and reports" 
        />
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 border-b border-border">
        <button
          onClick={() => setActiveTab("subscriptions")}
          className={`px-4 py-2 text-[13px] font-medium transition-colors rounded-t ${
            activeTab === "subscriptions"
              ? "bg-primary/10 text-primary border-b-2 border-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
          }`}
        >
          Subscriptions
        </button>
        <button
          onClick={() => setActiveTab("draws")}
          className={`px-4 py-2 text-[13px] font-medium transition-colors rounded-t ${
            activeTab === "draws"
              ? "bg-primary/10 text-primary border-b-2 border-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
          }`}
        >
          Draws
        </button>
        <button
          onClick={() => setActiveTab("income")}
          className={`px-4 py-2 text-[13px] font-medium transition-colors rounded-t ${
            activeTab === "income"
              ? "bg-primary/10 text-primary border-b-2 border-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
          }`}
        >
          Money received
        </button>
      </div>

      {/* Subscriptions Tab */}
      {activeTab === "subscriptions" && (
        <>
          {/* Tab Header with Download */}
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">Subscriptions Report</h2>
            {!loading && summary && (
              <DownloadMenu
                endpoint="/admin/reports/subscriptions"
                filters={{
                  from: subscriptionFilters.from,
                  to: subscriptionFilters.to,
                  search: subscriptionFilters.search,
                  packageId: subscriptionFilters.packageId,
                  status: subscriptionFilters.status,
                }}
                screenLabel="subscriptions"
                sections={[
                  {
                    label: "Subscriptions list",
                    endpoint: "/admin/reports/subscriptions",
                    screenLabel: "subscriptions",
                  },
                  {
                    label: "Summary",
                    endpoint: "/admin/reports/subscriptions/summary",
                    screenLabel: "subscriptions-summary",
                  },
                ]}
              />
            )}
          </div>

          {/* Filters */}
          <div className="bg-card border border-border rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-muted-foreground" />
                <h3 className="text-sm font-semibold">Filters</h3>
              </div>
              <p className="text-xs text-muted-foreground">Times are Lagos time (WAT)</p>
            </div>

            {/* Date Presets */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => applyDatePreset("today")}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => applyDatePreset("last7Days")}
              >
                Last 7 days
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => applyDatePreset("thisMonth")}
              >
                This month
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => applyDatePreset("allTime")}
              >
                All time
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium mb-1.5 block">From</label>
                <input
                  type="datetime-local"
                  value={subscriptionFilters.from ? subscriptionFilters.from.replace("Z", "").slice(0, 16) : ""}
                  onChange={(e) => {
                    if (!e.target.value) {
                      setSubscriptionFilters({ ...subscriptionFilters, from: "" });
                      return;
                    }
                    const date = new Date(e.target.value);
                    const year = date.getFullYear();
                    const month = date.getMonth() + 1;
                    const day = date.getDate();
                    const hour = date.getHours();
                    const minute = date.getMinutes();
                    const second = date.getSeconds();
                    // Convert Lagos time to UTC
                    const lagosDate = new Date(year, month - 1, day, hour, minute, second);
                    const utcTimestamp = lagosDate.getTime() - (1 * 60 * 60 * 1000); // UTC+1
                    setSubscriptionFilters({ ...subscriptionFilters, from: new Date(utcTimestamp).toISOString() });
                  }}
                  className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">To</label>
                <input
                  type="datetime-local"
                  value={subscriptionFilters.to ? subscriptionFilters.to.replace("Z", "").slice(0, 16) : ""}
                  onChange={(e) => {
                    if (!e.target.value) {
                      setSubscriptionFilters({ ...subscriptionFilters, to: "" });
                      return;
                    }
                    const date = new Date(e.target.value);
                    const year = date.getFullYear();
                    const month = date.getMonth() + 1;
                    const day = date.getDate();
                    const hour = date.getHours();
                    const minute = date.getMinutes();
                    const second = date.getSeconds();
                    // Convert Lagos time to UTC
                    const lagosDate = new Date(year, month - 1, day, hour, minute, second);
                    const utcTimestamp = lagosDate.getTime() - (1 * 60 * 60 * 1000); // UTC+1
                    setSubscriptionFilters({ ...subscriptionFilters, to: new Date(utcTimestamp).toISOString() });
                  }}
                  className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Search</label>
                <input
                  type="text"
                  value={subscriptionFilters.search}
                  onChange={(e) => setSubscriptionFilters({ ...subscriptionFilters, search: e.target.value })}
                  placeholder="Email or phone"
                  className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Package</label>
                <select
                  value={subscriptionFilters.packageId}
                  onChange={(e) => setSubscriptionFilters({ ...subscriptionFilters, packageId: e.target.value })}
                  className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
                >
                  <option value="">All packages</option>
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>{pkg.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Status</label>
                <select
                  value={subscriptionFilters.status}
                  onChange={(e) => setSubscriptionFilters({ ...subscriptionFilters, status: e.target.value })}
                  className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
                >
                  <option value="">All</option>
                  <option value="ACTIVE">Active</option>
                  <option value="EXPIRED">Expired</option>
                  <option value="PENDING_PAYMENT">Pending payment</option>
                </select>
              </div>
            </div>

            {/* Active Filters */}
            {(subscriptionFilters.from || subscriptionFilters.to || subscriptionFilters.search || subscriptionFilters.packageId || subscriptionFilters.status) && (
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs text-muted-foreground">Active filters:</span>
                {subscriptionFilters.from && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                    From: {formatDateTime(subscriptionFilters.from)}
                    <X
                      size={14}
                      className="cursor-pointer hover:text-foreground"
                      onClick={() => setSubscriptionFilters({ ...subscriptionFilters, from: "" })}
                    />
                  </span>
                )}
                {subscriptionFilters.to && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                    To: {formatDateTime(subscriptionFilters.to)}
                    <X
                      size={14}
                      className="cursor-pointer hover:text-foreground"
                      onClick={() => setSubscriptionFilters({ ...subscriptionFilters, to: "" })}
                    />
                  </span>
                )}
                {subscriptionFilters.search && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                    Search: {subscriptionFilters.search}
                    <X
                      size={14}
                      className="cursor-pointer hover:text-foreground"
                      onClick={() => setSubscriptionFilters({ ...subscriptionFilters, search: "" })}
                    />
                  </span>
                )}
                {subscriptionFilters.packageId && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                    Package: {packages.find(p => p.id.toString() === subscriptionFilters.packageId)?.name}
                    <X
                      size={14}
                      className="cursor-pointer hover:text-foreground"
                      onClick={() => setSubscriptionFilters({ ...subscriptionFilters, packageId: "" })}
                    />
                  </span>
                )}
                {subscriptionFilters.status && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                    Status: {subscriptionFilters.status}
                    <X
                      size={14}
                      className="cursor-pointer hover:text-foreground"
                      onClick={() => setSubscriptionFilters({ ...subscriptionFilters, status: "" })}
                    />
                  </span>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <Button onClick={applySubscriptionFilters} size="sm">
                Apply Filters
              </Button>
              <Button onClick={clearSubscriptionFilters} variant="outline" size="sm">
                Clear filters
              </Button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="text-destructive text-sm font-medium mb-1">Error</p>
                  <p className="text-destructive/80 text-sm">{error}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadSubscriptionReport}
                  className="shrink-0"
                >
                  Retry
                </Button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {loading && <DataTableSkeleton rows={5} columns={8} />}

          {/* Summary Tiles */}
          {!loading && summary && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Subscriptions */}
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-secondary/50 flex items-center justify-center">
                    <Users size={18} className="text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">All subscriptions</p>
                </div>
                <p className="text-2xl font-bold tabular-nums">{summary.totalSubscriptions.toLocaleString()}</p>
              </div>

              {/* Total Revenue */}
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-secondary/50 flex items-center justify-center">
                    <CreditCard size={18} className="text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Revenue (paid)</p>
                </div>
                <p className="text-2xl font-bold tabular-nums">₦{summary.totalRevenue.toLocaleString()}</p>
              </div>

              {/* By Status */}
              {summary.byStatus && (summary.byStatus as Array<{ status: string; count: number }>).map((item) => (
                <div key={item.status} className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <StatusBadge status={item.status as any} size="sm" />
                  </div>
                  <p className="text-2xl font-bold tabular-nums">{item.count.toLocaleString()}</p>
                </div>
              ))}
            </div>
            </>
          )}

          {/* By Package Breakdown */}
          {!loading && summary && summary.byPackage && summary.byPackage.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-4">
              <h3 className="text-sm font-semibold mb-4">By Package</h3>
              <div className="space-y-3">
                {(summary.byPackage as Array<{ packageName: string; count: number; revenue: number }>).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="flex items-center gap-3">
                      <Smartphone size={16} className="text-muted-foreground" />
                      <div>
                        <p className="font-medium text-sm">{item.packageName}</p>
                        <p className="text-xs text-muted-foreground">{item.count} subscriptions</p>
                      </div>
                    </div>
                    <p className="font-semibold tabular-nums">₦{item.revenue.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Table */}
          {!loading && subscriptionData && subscriptionData.entries.length > 0 && (
            <>
              <DataTableContainer>
                <DataTableHeader>
                  <DataTableRow>
                    <DataTableHead>Subscriber</DataTableHead>
                    <DataTableHead>Phone</DataTableHead>
                    <DataTableHead>Package</DataTableHead>
                    <DataTableHead align="right">Amount</DataTableHead>
                    <DataTableHead>Status</DataTableHead>
                    <DataTableHead>Starts</DataTableHead>
                    <DataTableHead>Expires</DataTableHead>
                    <DataTableHead>Created</DataTableHead>
                  </DataTableRow>
                </DataTableHeader>
                <DataTableBody>
                  {subscriptionData.entries.map((entry) => (
                    <DataTableRow key={entry.id}>
                      <DataTableCell>
                        <DataTableCellStack
                          primary={entry.subscriberName}
                          secondary={entry.email}
                        />
                      </DataTableCell>
                      <DataTableCell>{entry.phoneNumber}</DataTableCell>
                      <DataTableCell>{entry.packageName}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums font-medium">
                        ₦{entry.amount.toLocaleString()}
                      </DataTableCell>
                      <DataTableCell>
                        <StatusBadge status={entry.status} />
                      </DataTableCell>
                      <DataTableCell className="text-muted-foreground">
                        {formatDate(entry.startsAt)}
                      </DataTableCell>
                      <DataTableCell className="text-muted-foreground">
                        {formatDate(entry.expiresAt)}
                      </DataTableCell>
                      <DataTableCell className="text-muted-foreground">
                        {formatDate(entry.createdAt)}
                      </DataTableCell>
                    </DataTableRow>
                  ))}
                </DataTableBody>
              </DataTableContainer>

              {/* Pagination */}
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing {subscriptionData.entries.length} of {subscriptionData.total.toLocaleString()} subscriptions
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSubscriptionPage(p => Math.max(0, p - 1))}
                    disabled={subscriptionPage === 0 || loading}
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSubscriptionPage(p => p + 1)}
                    disabled={(subscriptionData?.entries.length || 0) < subscriptionPageSize || loading}
                  >
                    Next
                    <ChevronRight size={16} />
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* Empty State */}
          {!loading && subscriptionData && subscriptionData.entries.length === 0 && (
            <DataTableEmpty
              message="No subscriptions found matching your filters."
              icon={<Users size={32} className="text-muted-foreground" />}
              action={
                <Button onClick={clearSubscriptionFilters} variant="outline" size="sm">
                  Clear filters
                </Button>
              }
            />
          )}
        </>
      )}

      {/* Draws Tab */}
      {activeTab === "draws" && <DrawsReport />}

      {/* Money Received Tab */}
      {activeTab === "income" && <MoneyReceivedReport />}
    </div>
  );
}
