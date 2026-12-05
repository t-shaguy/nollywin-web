"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, CreditCard, X, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/admin/status-badge";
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
import { formatDate, formatDateTime } from "@/lib/utils/date-format";
import {
  getIncomeSummary,
  getPaymentsList,
  type IncomeSummaryResponse,
  type PaymentsListResponse,
  type PaymentStatus,
  type PaymentProduct,
  type PaymentSource,
} from "@/lib/api/admin-reports-money";
import {
  lagosToUTC,
  formatMoney,
  formatPercentage,
  getProductLabel,
  getSourceLabel,
  getOriginLabel,
  getMoneyReportPresets,
} from "@/lib/utils/money-report-utils";
import { getPackages, type SubscriptionPackage } from "@/lib/api/admin";
import { adminLogger } from "@/lib/utils/admin-response-handler";
import { DownloadMenu } from "@/components/admin/download-menu";

type SubTab = "overview" | "payments";

export function MoneyReceivedReport() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [subTab, setSubTab] = useState<SubTab>("overview");
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  
  // Shared filters (date range)
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  // Overview state
  const [overviewData, setOverviewData] = useState<IncomeSummaryResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  
  // Payments state
  const [paymentsData, setPaymentsData] = useState<PaymentsListResponse | null>(null);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const [paymentsPage, setPaymentsPage] = useState(0);
  const [paymentsPageSize] = useState(50);
  const [paymentsFilters, setPaymentsFilters] = useState<{
    status: PaymentStatus | "";
    packageId: string;
    product: PaymentProduct | "";
    source: PaymentSource | "";
    search: string;
  }>({
    status: "",
    packageId: "",
    product: "",
    source: "",
    search: "",
  });
  
  // Copied reference tracking
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  
  // Load packages on mount
  useEffect(() => {
    async function loadPackages() {
      try {
        const data = await getPackages();
        setPackages(data);
      } catch (err) {
        adminLogger.error("Failed to load packages", err);
      }
    }
    loadPackages();
  }, []);
  
  // Apply date preset
  const applyPreset = (preset: "today" | "last7Days" | "thisMonth") => {
    const presets = getMoneyReportPresets();
    const selected = presets[preset];
    
    // Convert back to Lagos local date strings for the input fields
    // The UTC timestamps will be generated when we fetch data
    const fromDate = new Date(selected.from).toISOString().split("T")[0];
    const toDate = new Date(selected.to).toISOString().split("T")[0];
    
    setDateFrom(fromDate);
    setDateTo(toDate);
  };
  
  // Load overview data
  const loadOverview = async () => {
    if (!dateFrom || !dateTo) {
      setOverviewError("Please select both From and To dates");
      return;
    }
    
    // Validate from <= to
    if (new Date(dateFrom) > new Date(dateTo)) {
      setOverviewError("'From' date must be on or before 'To' date");
      return;
    }
    
    try {
      setOverviewLoading(true);
      setOverviewError(null);
      
      const data = await getIncomeSummary({
        from: lagosToUTC(dateFrom, false),
        to: lagosToUTC(dateTo, true),
      });
      
      setOverviewData(data);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      
      if (errorObj.status === 403) {
        setOverviewError("access_denied");
      } else if (errorObj.status && errorObj.status >= 400 && errorObj.status < 500) {
        setOverviewError(errorObj.message || "Invalid request");
      } else {
        adminLogger.error("Failed to load income summary", err);
        setOverviewError(errorObj.message || "Failed to load income summary");
      }
    } finally {
      setOverviewLoading(false);
    }
  };
  
  // Load payments data
  const loadPayments = async () => {
    if (!dateFrom || !dateTo) {
      setPaymentsError("Please select both From and To dates");
      return;
    }
    
    // Validate from <= to
    if (new Date(dateFrom) > new Date(dateTo)) {
      setPaymentsError("'From' date must be on or before 'To' date");
      return;
    }
    
    try {
      setPaymentsLoading(true);
      setPaymentsError(null);
      
      const filters: Parameters<typeof getPaymentsList>[0] = {
        from: lagosToUTC(dateFrom, false),
        to: lagosToUTC(dateTo, true),
        page: paymentsPage,
        size: paymentsPageSize,
      };
      
      if (paymentsFilters.status) filters.status = paymentsFilters.status;
      if (paymentsFilters.packageId) filters.packageId = paymentsFilters.packageId;
      if (paymentsFilters.product) filters.product = paymentsFilters.product;
      if (paymentsFilters.source) filters.source = paymentsFilters.source;
      if (paymentsFilters.search) filters.search = paymentsFilters.search;
      
      const data = await getPaymentsList(filters);
      setPaymentsData(data);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      
      if (errorObj.status === 403) {
        setPaymentsError("access_denied");
      } else if (errorObj.status && errorObj.status >= 400 && errorObj.status < 500) {
        setPaymentsError(errorObj.message || "Invalid request");
      } else {
        adminLogger.error("Failed to load payments", err);
        setPaymentsError(errorObj.message || "Failed to load payments");
      }
    } finally {
      setPaymentsLoading(false);
    }
  };
  
  // Clear all filters
  const clearFilters = () => {
    setDateFrom("");
    setDateTo("");
    setPaymentsFilters({
      status: "",
      packageId: "",
      product: "",
      source: "",
      search: "",
    });
    setPaymentsPage(0);
    setOverviewData(null);
    setPaymentsData(null);
  };
  
  // Remove individual filter chip
  const removeFilter = (key: keyof typeof paymentsFilters) => {
    setPaymentsFilters({ ...paymentsFilters, [key]: "" });
    setPaymentsPage(0);
  };
  
  // Apply filters (load data)
  const applyFilters = () => {
    setPaymentsPage(0);
    if (subTab === "overview") {
      loadOverview();
    } else {
      loadPayments();
    }
  };
  
  // Load data when sub-tab or page changes
  useEffect(() => {
    if (subTab === "overview" && overviewData === null && dateFrom && dateTo) {
      loadOverview();
    } else if (subTab === "payments" && paymentsData === null && dateFrom && dateTo) {
      loadPayments();
    }
  }, [subTab]);
  
  useEffect(() => {
    if (subTab === "payments" && dateFrom && dateTo) {
      loadPayments();
    }
  }, [paymentsPage]);
  
  // Copy reference to clipboard
  const copyReference = async (ref: string) => {
    try {
      await navigator.clipboard.writeText(ref);
      setCopiedRef(ref);
      setTimeout(() => setCopiedRef(null), 2000);
    } catch (err) {
      adminLogger.error("Failed to copy reference", err);
    }
  };
  
  // Active filter chips
  const activeFilterChips = Object.entries(paymentsFilters)
    .filter(([_, value]) => value !== "")
    .map(([key, value]) => {
      let label = "";
      switch (key) {
        case "status":
          label = `Status: ${value}`;
          break;
        case "packageId":
          const pkg = packages.find((p) => p.id.toString() === value);
          label = `Plan: ${pkg?.name || value}`;
          break;
        case "product":
          label = `Product: ${getProductLabel(value)}`;
          break;
        case "source":
          label = `Source: ${getSourceLabel(value)}`;
          break;
        case "search":
          label = `Search: ${value}`;
          break;
      }
      return { key: key as keyof typeof paymentsFilters, label };
    });
  
  return (
    <div className="space-y-6">
      {/* Helper Text */}
      <p className="text-xs text-muted-foreground">
        Money received counts successful payments by the time they were confirmed. Payment attempts are counted by the time they were started, so totals can differ slightly at the edges of a day.
      </p>
      
      {/* Sub-tab Navigation */}
      <div className="flex gap-1 border-b border-border">
        <button
          onClick={() => setSubTab("overview")}
          className={`px-4 py-2 text-[13px] font-medium transition-colors rounded-t ${
            subTab === "overview"
              ? "bg-primary/10 text-primary border-b-2 border-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setSubTab("payments")}
          className={`px-4 py-2 text-[13px] font-medium transition-colors rounded-t ${
            subTab === "payments"
              ? "bg-primary/10 text-primary border-b-2 border-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
          }`}
        >
          Payments
        </button>
      </div>
      
      {/* Shared Filter Bar */}
      <div className="bg-card border border-border rounded p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-muted-foreground" />
            <h3 className="text-sm font-semibold">Date Range</h3>
          </div>
          <p className="text-xs text-muted-foreground">Times are WAT</p>
        </div>
        
        {/* Date Presets */}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => applyPreset("today")}>
            Today
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset("last7Days")}>
            Last 7 days
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset("thisMonth")}>
            This month
          </Button>
        </div>
        
        {/* Date Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium mb-1.5 block">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 h-8 text-[13px] rounded border border-border bg-background"
            />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 h-8 text-[13px] rounded border border-border bg-background"
            />
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={applyFilters} size="sm">
            Apply Filters
          </Button>
          <Button onClick={clearFilters} variant="outline" size="sm">
            Clear filters
          </Button>
          {subTab === "overview" && dateFrom && dateTo && (
            <DownloadMenu
              endpoint="/admin/reports/income"
              filters={{
                from: lagosToUTC(dateFrom, false),
                to: lagosToUTC(dateTo, true),
              }}
              screenLabel="income-overview"
            />
          )}
        </div>
      </div>
      
      {/* Payments Sub-tab: Additional Filters */}
      {subTab === "payments" && (
        <div className="bg-card border border-border rounded p-4 space-y-4">
          <h3 className="text-sm font-semibold">Additional Filters</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block">Status</label>
              <select
                value={paymentsFilters.status}
                onChange={(e) => setPaymentsFilters({ ...paymentsFilters, status: e.target.value as PaymentStatus | "" })}
                className="w-full px-3 h-8 text-[13px] rounded border border-border bg-background"
              >
                <option value="">All</option>
                <option value="SUCCESS">Success</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
                <option value="ABANDONED">Abandoned</option>
              </select>
            </div>
            
            <div>
              <label className="text-xs font-medium mb-1.5 block">Plan</label>
              <select
                value={paymentsFilters.packageId}
                onChange={(e) => setPaymentsFilters({ ...paymentsFilters, packageId: e.target.value })}
                className="w-full px-3 h-8 text-[13px] rounded border border-border bg-background"
              >
                <option value="">All</option>
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="text-xs font-medium mb-1.5 block">Product</label>
              <select
                value={paymentsFilters.product}
                onChange={(e) => setPaymentsFilters({ ...paymentsFilters, product: e.target.value as PaymentProduct | "" })}
                className="w-full px-3 h-8 text-[13px] rounded border border-border bg-background"
              >
                <option value="">All</option>
                <option value="SUBSCRIPTIONS">Subscriptions</option>
                <option value="TOKEN_TOPUPS">Token top-ups</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            
            <div>
              <label className="text-xs font-medium mb-1.5 block">Source</label>
              <select
                value={paymentsFilters.source}
                onChange={(e) => setPaymentsFilters({ ...paymentsFilters, source: e.target.value as PaymentSource | "" })}
                className="w-full px-3 h-8 text-[13px] rounded border border-border bg-background"
              >
                <option value="">All</option>
                <option value="WEB">Web</option>
                <option value="AIRTIME">Airtime</option>
                <option value="USSD">USSD</option>
              </select>
            </div>
            
            <div className="md:col-span-2">
              <label className="text-xs font-medium mb-1.5 block">Search</label>
              <input
                type="text"
                value={paymentsFilters.search}
                onChange={(e) => setPaymentsFilters({ ...paymentsFilters, search: e.target.value })}
                placeholder="Phone, email, name or reference"
                className="w-full px-3 h-8 text-[13px] rounded border border-border bg-background"
              />
            </div>
          </div>
          
          {/* Active Filter Chips */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {activeFilterChips.map(({ key, label }) => (
                <Badge key={key} className="flex items-center gap-1.5 pr-1">
                  <span>{label}</span>
                  <button
                    onClick={() => removeFilter(key)}
                    className="hover:bg-primary/20 rounded p-0.5"
                  >
                    <X size={12} />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          
          {/* Download Button */}
          {dateFrom && dateTo && (
            <div className="pt-2 flex gap-2">
              <DownloadMenu
                endpoint="/admin/reports/income/payments"
                filters={{
                  from: lagosToUTC(dateFrom, false),
                  to: lagosToUTC(dateTo, true),
                  ...(paymentsFilters.status && { status: paymentsFilters.status }),
                  ...(paymentsFilters.packageId && { packageId: paymentsFilters.packageId }),
                  ...(paymentsFilters.product && { product: paymentsFilters.product }),
                  ...(paymentsFilters.source && { source: paymentsFilters.source }),
                  ...(paymentsFilters.search && { search: paymentsFilters.search }),
                }}
                screenLabel="income-payments"
              />
            </div>
          )}
        </div>
      )}
      
      {/* Overview Sub-tab Content */}
      {subTab === "overview" && (
        <>
          {/* Error State */}
          {overviewError && overviewError !== "access_denied" && (
            <div className="bg-destructive/10 border border-destructive/30 rounded p-4 text-destructive text-sm">
              {overviewError}
            </div>
          )}
          
          {/* Access Denied State */}
          {overviewError === "access_denied" && (
            <div className="bg-card border border-border rounded p-12 text-center">
              <div className="max-w-md mx-auto space-y-3">
                <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
                  <X size={24} className="text-destructive" />
                </div>
                <h3 className="font-semibold">No access to this report</h3>
                <p className="text-sm text-muted-foreground">
                  You don't have permission to view the Money Received report. Contact your system administrator.
                </p>
              </div>
            </div>
          )}
          
          {/* Loading State */}
          {overviewLoading && (
            <div className="bg-card border border-border rounded p-12 text-center text-muted-foreground text-sm">
              Loading income summary...
            </div>
          )}
          
          {/* Data Display */}
          {!overviewLoading && overviewData && (
            <>
              {/* Summary Tiles */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-card border border-border rounded p-4">
                  <div className="w-8 h-8 rounded bg-secondary/50 flex items-center justify-center mb-3">
                    <CreditCard size={16} className="text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Total income</p>
                  <p className="text-2xl font-bold mt-1 tabular-nums">{formatMoney(overviewData.totalIncome)}</p>
                </div>
                
                <div className="bg-card border border-border rounded p-4">
                  <div className="w-8 h-8 rounded bg-secondary/50 flex items-center justify-center mb-3">
                    <CreditCard size={16} className="text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Payments</p>
                  <p className="text-2xl font-bold mt-1 tabular-nums">{overviewData.paymentCount.toLocaleString()}</p>
                </div>
              </div>
              
              {/* By Plan Table */}
              <div className="bg-card border border-border rounded p-4">
                <h3 className="text-sm font-semibold mb-3">By plan</h3>
                <DataTableContainer>
                  <DataTableHeader>
                    <DataTableRow>
                      <DataTableHead>Plan</DataTableHead>
                      <DataTableHead align="right">Amount</DataTableHead>
                      <DataTableHead align="right">Payments</DataTableHead>
                    </DataTableRow>
                  </DataTableHeader>
                  <DataTableBody>
                    {overviewData.byPlan.map((item) => (
                      <DataTableRow key={item.packageId}>
                        <DataTableCell className="font-medium">{item.plan}</DataTableCell>
                        <DataTableCell align="right" className="tabular-nums">{formatMoney(item.amount)}</DataTableCell>
                        <DataTableCell align="right" className="tabular-nums">{item.count.toLocaleString()}</DataTableCell>
                      </DataTableRow>
                    ))}
                  </DataTableBody>
                </DataTableContainer>
              </div>
              
              {/* By Product */}
              <div className="bg-card border border-border rounded p-4">
                <h3 className="text-sm font-semibold mb-3">By product</h3>
                <div className="space-y-2">
                  {overviewData.byProduct.map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <span className={item.amount === 0 ? "text-muted-foreground" : ""}>{getProductLabel(item.key)}</span>
                      <div className="flex items-center gap-4">
                        <span className={`text-sm tabular-nums ${item.amount === 0 ? "text-muted-foreground" : ""}`}>
                          {item.count.toLocaleString()} payments
                        </span>
                        <span className={`font-medium tabular-nums ${item.amount === 0 ? "text-muted-foreground" : ""}`}>
                          {formatMoney(item.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* By Channel */}
              <div className="bg-card border border-border rounded p-4">
                <h3 className="text-sm font-semibold mb-3">By channel</h3>
                <div className="space-y-2">
                  {overviewData.bySource.map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <span className={item.amount === 0 ? "text-muted-foreground" : ""}>{getSourceLabel(item.key)}</span>
                      <div className="flex items-center gap-4">
                        <span className={`text-sm tabular-nums ${item.amount === 0 ? "text-muted-foreground" : ""}`}>
                          {item.count.toLocaleString()} payments
                        </span>
                        <span className={`font-medium tabular-nums ${item.amount === 0 ? "text-muted-foreground" : ""}`}>
                          {formatMoney(item.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                  
                  {/* Telco Total */}
                  <div className="flex items-center justify-between py-2 bg-secondary/20 px-2 rounded">
                    <span className={overviewData.telcoTotal.amount === 0 ? "text-muted-foreground font-medium" : "font-medium"}>
                      Airtime + USSD
                    </span>
                    <div className="flex items-center gap-4">
                      <span className={`text-sm tabular-nums ${overviewData.telcoTotal.amount === 0 ? "text-muted-foreground" : ""}`}>
                        {overviewData.telcoTotal.count.toLocaleString()} payments
                      </span>
                      <span className={`font-medium tabular-nums ${overviewData.telcoTotal.amount === 0 ? "text-muted-foreground" : ""}`}>
                        {formatMoney(overviewData.telcoTotal.amount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* By App */}
              <div className="bg-card border border-border rounded p-4">
                <h3 className="text-sm font-semibold mb-3">By app</h3>
                <div className="space-y-2">
                  {overviewData.byOrigin.map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <span className={item.amount === 0 ? "text-muted-foreground" : ""}>{getOriginLabel(item.key)}</span>
                      <div className="flex items-center gap-4">
                        <span className={`text-sm tabular-nums ${item.amount === 0 ? "text-muted-foreground" : ""}`}>
                          {item.count.toLocaleString()} payments
                        </span>
                        <span className={`font-medium tabular-nums ${item.amount === 0 ? "text-muted-foreground" : ""}`}>
                          {formatMoney(item.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
          
          {/* Empty State */}
          {!overviewLoading && !overviewData && !overviewError && (
            <div className="bg-card border border-border rounded p-12 text-center">
              <p className="text-muted-foreground text-sm">Select a date range and click Apply Filters to view income data.</p>
            </div>
          )}
        </>
      )}
      
      {/* Payments Sub-tab Content */}
      {subTab === "payments" && (
        <>
          {/* Error State */}
          {paymentsError && paymentsError !== "access_denied" && (
            <div className="bg-destructive/10 border border-destructive/30 rounded p-4 flex items-center justify-between">
              <span className="text-destructive text-sm">{paymentsError}</span>
              <Button onClick={loadPayments} size="sm" variant="outline">
                Retry
              </Button>
            </div>
          )}
          
          {/* Access Denied State */}
          {paymentsError === "access_denied" && (
            <div className="bg-card border border-border rounded p-12 text-center">
              <div className="max-w-md mx-auto space-y-3">
                <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
                  <X size={24} className="text-destructive" />
                </div>
                <h3 className="font-semibold">No access to this report</h3>
                <p className="text-sm text-muted-foreground">
                  You don't have permission to view the Money Received report. Contact your system administrator.
                </p>
              </div>
            </div>
          )}
          
          {/* Loading State */}
          {paymentsLoading && (
            <div className="bg-card border border-border rounded p-12 text-center text-muted-foreground text-sm">
              Loading payments...
            </div>
          )}
          
          {/* Data Display */}
          {!paymentsLoading && paymentsData && (
            <>
              {/* Summary Tiles */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-card border border-border rounded p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Attempts</p>
                  <p className="text-2xl font-bold mt-1 tabular-nums">{paymentsData.summary.attempts.toLocaleString()}</p>
                </div>
                
                <div className="bg-card border border-border rounded p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Successful</p>
                  <p className="text-2xl font-bold mt-1 tabular-nums">{paymentsData.summary.successful.toLocaleString()}</p>
                </div>
                
                <div className="bg-card border border-border rounded p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Success rate</p>
                  <p className="text-2xl font-bold tabular-nums">{formatPercentage(paymentsData.summary.successRate)}</p>
                  <p className="text-xs text-muted-foreground mt-1">Pending attempts count as not successful</p>
                </div>
                
                <div className="bg-card border border-border rounded p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Amount collected</p>
                  <p className="text-2xl font-bold mt-1 tabular-nums">{formatMoney(paymentsData.summary.amountCollected)}</p>
                </div>
              </div>
              
              {/* By Status Chips */}
              <div className="flex flex-wrap gap-2">
                {paymentsData.summary.byStatus.map((item) => (
                  <div key={item.status} className="bg-card border border-border rounded px-3 py-2 flex items-center gap-3">
                    <StatusBadge status={item.status} showDot={true} />
                    <div className="text-sm">
                      <span className="font-medium tabular-nums">{item.count.toLocaleString()}</span>
                      <span className="text-muted-foreground mx-1">·</span>
                      <span className="tabular-nums">{formatMoney(item.amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* By Plan Funnel */}
              <div className="bg-card border border-border rounded p-4">
                <h3 className="text-sm font-semibold mb-3">By plan</h3>
                {paymentsData.byPlan.length > 0 ? (
                  <DataTableContainer>
                    <DataTableHeader>
                      <DataTableRow>
                        <DataTableHead>Plan</DataTableHead>
                        <DataTableHead align="right">Attempts</DataTableHead>
                        <DataTableHead align="right">Successful</DataTableHead>
                        <DataTableHead align="right">Failed</DataTableHead>
                        <DataTableHead align="right">Abandoned</DataTableHead>
                        <DataTableHead align="right">Pending</DataTableHead>
                        <DataTableHead align="right">Success rate</DataTableHead>
                        <DataTableHead align="right">Amount collected</DataTableHead>
                      </DataTableRow>
                    </DataTableHeader>
                    <DataTableBody>
                      {paymentsData.byPlan.map((item) => (
                        <DataTableRow key={item.packageId || "none"}>
                          <DataTableCell className="font-medium">{item.key}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.attempts.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.successful.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.failed.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.abandoned.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.pending.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{formatPercentage(item.successRate)}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums font-medium">{formatMoney(item.amountCollected)}</DataTableCell>
                        </DataTableRow>
                      ))}
                    </DataTableBody>
                  </DataTableContainer>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No attempts match these filters.</p>
                )}
              </div>
              
              {/* By Channel Funnel */}
              <div className="bg-card border border-border rounded p-4">
                <h3 className="text-sm font-semibold mb-3">By channel</h3>
                {paymentsData.bySource.length > 0 ? (
                  <DataTableContainer>
                    <DataTableHeader>
                      <DataTableRow>
                        <DataTableHead>Channel</DataTableHead>
                        <DataTableHead align="right">Attempts</DataTableHead>
                        <DataTableHead align="right">Successful</DataTableHead>
                        <DataTableHead align="right">Failed</DataTableHead>
                        <DataTableHead align="right">Abandoned</DataTableHead>
                        <DataTableHead align="right">Pending</DataTableHead>
                        <DataTableHead align="right">Success rate</DataTableHead>
                        <DataTableHead align="right">Amount collected</DataTableHead>
                      </DataTableRow>
                    </DataTableHeader>
                    <DataTableBody>
                      {paymentsData.bySource.map((item) => (
                        <DataTableRow key={item.key}>
                          <DataTableCell className="font-medium">{getSourceLabel(item.key)}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.attempts.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.successful.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.failed.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.abandoned.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{item.pending.toLocaleString()}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums">{formatPercentage(item.successRate)}</DataTableCell>
                          <DataTableCell align="right" className="tabular-nums font-medium">{formatMoney(item.amountCollected)}</DataTableCell>
                        </DataTableRow>
                      ))}
                    </DataTableBody>
                  </DataTableContainer>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No attempts match these filters.</p>
                )}
              </div>
              
              {/* Payments Table */}
              <div className="bg-card border border-border rounded p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">Payments</h3>
                  <span className="text-xs text-muted-foreground">
                    {paymentsData.total.toLocaleString()} total
                  </span>
                </div>
                
                {paymentsData.payments.length > 0 ? (
                  <>
                    <DataTableContainer>
                      <DataTableHeader>
                        <DataTableRow>
                          <DataTableHead>Started</DataTableHead>
                          <DataTableHead>Confirmed</DataTableHead>
                          <DataTableHead>Payer</DataTableHead>
                          <DataTableHead>Phone</DataTableHead>
                          <DataTableHead>Plan</DataTableHead>
                          <DataTableHead>Product</DataTableHead>
                          <DataTableHead>Channel</DataTableHead>
                          <DataTableHead>App</DataTableHead>
                          <DataTableHead align="right">Amount</DataTableHead>
                          <DataTableHead>Status</DataTableHead>
                          <DataTableHead>Reference</DataTableHead>
                        </DataTableRow>
                      </DataTableHeader>
                      <DataTableBody>
                        {paymentsData.payments.map((payment) => (
                          <DataTableRow key={payment.paymentId}>
                            <DataTableCell className="text-muted-foreground">{formatDateTime(payment.initiatedAt)}</DataTableCell>
                            <DataTableCell className="text-muted-foreground">
                              {payment.verifiedAt ? formatDateTime(payment.verifiedAt) : "—"}
                            </DataTableCell>
                            <DataTableCell>
                              <DataTableCellStack
                                primary={payment.name}
                                secondary={<span className="text-muted-foreground">{payment.email}</span>}
                              />
                            </DataTableCell>
                            <DataTableCell>{payment.phoneNumber}</DataTableCell>
                            <DataTableCell>{payment.plan || "—"}</DataTableCell>
                            <DataTableCell>{getProductLabel(payment.product)}</DataTableCell>
                            <DataTableCell>{getSourceLabel(payment.source)}</DataTableCell>
                            <DataTableCell>{getOriginLabel(payment.originChannel)}</DataTableCell>
                            <DataTableCell align="right" className="tabular-nums font-medium">
                              {formatMoney(payment.amount)}
                            </DataTableCell>
                            <DataTableCell>
                              <StatusBadge status={payment.status} />
                            </DataTableCell>
                            <DataTableCell>
                              <div className="flex items-center gap-2">
                                <span
                                  className="font-mono text-xs truncate max-w-[100px]"
                                  title={payment.reference}
                                >
                                  {payment.reference}
                                </span>
                                <button
                                  onClick={() => copyReference(payment.reference)}
                                  className="p-1 hover:bg-secondary rounded"
                                  title={payment.reference}
                                >
                                  {copiedRef === payment.reference ? (
                                    <Check size={12} className="text-success" />
                                  ) : (
                                    <Copy size={12} className="text-muted-foreground" />
                                  )}
                                </button>
                              </div>
                            </DataTableCell>
                          </DataTableRow>
                        ))}
                      </DataTableBody>
                    </DataTableContainer>
                    
                    {/* Pagination */}
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                      <span className="text-xs text-muted-foreground">
                        Page {paymentsPage + 1} of {Math.ceil(paymentsData.total / paymentsPageSize)}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPaymentsPage(Math.max(0, paymentsPage - 1))}
                          disabled={paymentsPage === 0}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPaymentsPage(paymentsPage + 1)}
                          disabled={paymentsPage >= Math.ceil(paymentsData.total / paymentsPageSize) - 1}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="bg-secondary/20 rounded p-12 text-center space-y-3">
                    <p className="text-muted-foreground text-sm">No payments match these filters.</p>
                    <Button onClick={clearFilters} variant="outline" size="sm">
                      Clear filters
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
          
          {/* Empty State */}
          {!paymentsLoading && !paymentsData && !paymentsError && (
            <div className="bg-card border border-border rounded p-12 text-center">
              <p className="text-muted-foreground text-sm">Select a date range and click Apply Filters to view payments.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
