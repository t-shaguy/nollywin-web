/**
 * Draws Report - 3 Levels
 * 
 * Level 1: Draws list with filters
 * Level 2: Draw split by plan with summary tiles
 * Level 3: Leaderboard for draw or specific plan
 */

"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  Filter, X, ChevronRight, ChevronLeft, Trophy, 
  Users, Gamepad2, CreditCard, TrendingUp, Info 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { DownloadMenu } from "@/components/admin/download-menu";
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
  getDrawsList,
  getDrawPlanSplit,
  getDrawLeaderboard,
  type DrawListItem,
  type DrawsListResponse,
  type DrawPlanSplitResponse,
  type DrawLeaderboardResponse,
} from "@/lib/api/admin-reports-draws";
import { getPackages, type SubscriptionPackage } from "@/lib/api/admin";
import { useAdminToast } from "@/components/admin/toast";
import { adminLogger } from "@/lib/utils/admin-response-handler";

type ViewLevel = "list" | "plan-split" | "leaderboard";

export function DrawsReport() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useAdminToast();

  // Level state
  const [viewLevel, setViewLevel] = useState<ViewLevel>("list");
  const [selectedDrawId, setSelectedDrawId] = useState<string | null>(null);
  const [selectedDraw, setSelectedDraw] = useState<DrawListItem | null>(null);

  // Level 1: List state
  const [listData, setListData] = useState<DrawsListResponse | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [listPage, setListPage] = useState(0);
  const listPageSize = 50;
  const [listFilters, setListFilters] = useState({
    from: "",
    to: "",
    status: "" as "" | "ACTIVE" | "CLOSED",
    search: "",
  });

  // Level 2: Plan split state
  const [planSplitData, setPlanSplitData] = useState<DrawPlanSplitResponse | null>(null);
  const [planSplitLoading, setPlanSplitLoading] = useState(false);
  const [planSplitError, setPlanSplitError] = useState<string | null>(null);
  const [is409Error, setIs409Error] = useState(false);

  // Level 3: Leaderboard state
  const [leaderboardData, setLeaderboardData] = useState<DrawLeaderboardResponse | null>(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [leaderboardPage, setLeaderboardPage] = useState(0);
  const [leaderboardPageSize, setLeaderboardPageSize] = useState(50);
  const [leaderboardFilters, setLeaderboardFilters] = useState({
    packageId: "",
    search: "",
  });

  // Packages for filter dropdown
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);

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

  // Parse URL on mount
  useEffect(() => {
    const drawId = searchParams.get("draw");
    const planId = searchParams.get("plan");

    if (drawId && planId) {
      setSelectedDrawId(drawId);
      setLeaderboardFilters({ ...leaderboardFilters, packageId: planId });
      setViewLevel("leaderboard");
    } else if (drawId) {
      setSelectedDrawId(drawId);
      setViewLevel("plan-split");
    } else {
      setViewLevel("list");
    }
  }, []);

  // Load draws list
  const loadDrawsList = async () => {
    try {
      setListLoading(true);
      setListError(null);

      const data = await getDrawsList({
        ...listFilters,
        status: listFilters.status || undefined,
        page: listPage,
        size: listPageSize,
      });

      setListData(data);
    } catch (err) {
      const error = err as { status?: number; message?: string };
      
      // 403 - no access
      if (error.status === 403) {
        setListError("access_denied");
        return;
      }

      adminLogger.error("Failed to load draws list", err);
      setListError(error.message || "Failed to load draws");
    } finally {
      setListLoading(false);
    }
  };

  // Load plan split
  const loadPlanSplit = async (drawId: string) => {
    try {
      setPlanSplitLoading(true);
      setPlanSplitError(null);
      setIs409Error(false);

      const data = await getDrawPlanSplit(drawId);
      setPlanSplitData(data);
      setSelectedDraw(data.draw);
    } catch (err) {
      const error = err as { status?: number; message?: string };
      
      // 403 - no access
      if (error.status === 403) {
        setPlanSplitError("access_denied");
        return;
      }

      // 409 - old ticket draw
      if (error.status === 409) {
        setIs409Error(true);
        // Still load the draw info if available
        try {
          const listData = await getDrawsList({ search: drawId, page: 0, size: 1 });
          if (listData.draws.length > 0) {
            setSelectedDraw(listData.draws[0]);
          }
        } catch {}
        return;
      }

      adminLogger.error("Failed to load plan split", err);
      setPlanSplitError(error.message || "Failed to load draw details");
    } finally {
      setPlanSplitLoading(false);
    }
  };

  // Load leaderboard
  const loadLeaderboard = async (drawId: string, packageId?: string) => {
    try {
      setLeaderboardLoading(true);
      setLeaderboardError(null);

      const data = await getDrawLeaderboard(drawId, {
        packageId: packageId || undefined,
        search: leaderboardFilters.search || undefined,
        page: leaderboardPage,
        size: leaderboardPageSize,
      });

      setLeaderboardData(data);
      setSelectedDraw(data.draw);
    } catch (err) {
      const error = err as { status?: number; message?: string };
      
      // 403 - no access
      if (error.status === 403) {
        setLeaderboardError("access_denied");
        return;
      }

      adminLogger.error("Failed to load leaderboard", err);
      setLeaderboardError(error.message || "Failed to load leaderboard");
    } finally {
      setLeaderboardLoading(false);
    }
  };

  // Load data based on level
  useEffect(() => {
    if (viewLevel === "list") {
      loadDrawsList();
    } else if (viewLevel === "plan-split" && selectedDrawId) {
      loadPlanSplit(selectedDrawId);
    } else if (viewLevel === "leaderboard" && selectedDrawId) {
      loadLeaderboard(selectedDrawId, leaderboardFilters.packageId || undefined);
    }
  }, [viewLevel, listPage, leaderboardPage, leaderboardPageSize]);

  // Navigate to plan split
  const openPlanSplit = (drawId: string) => {
    setSelectedDrawId(drawId);
    router.push(`/admin/reports?draw=${drawId}`);
    setViewLevel("plan-split");
  };

  // Navigate to leaderboard
  const openLeaderboard = (drawId: string, packageId?: string) => {
    setSelectedDrawId(drawId);
    setLeaderboardPage(0);
    setLeaderboardFilters({ ...leaderboardFilters, packageId: packageId || "" });
    
    const params = new URLSearchParams({ draw: drawId });
    if (packageId) params.set("plan", packageId);
    router.push(`/admin/reports?${params.toString()}`);
    
    setViewLevel("leaderboard");
  };

  // Back to list
  const backToList = () => {
    setSelectedDrawId(null);
    setSelectedDraw(null);
    setPlanSplitData(null);
    setLeaderboardData(null);
    router.push("/admin/reports");
    setViewLevel("list");
  };

  // Back to plan split
  const backToPlanSplit = () => {
    if (selectedDrawId) {
      router.push(`/admin/reports?draw=${selectedDrawId}`);
      setViewLevel("plan-split");
    }
  };

  // Apply list filters
  const applyListFilters = () => {
    setListPage(0);
    loadDrawsList();
  };

  // Clear list filters
  const clearListFilters = () => {
    setListFilters({ from: "", to: "", status: "", search: "" });
    setListPage(0);
  };

  // Apply leaderboard filters
  const applyLeaderboardFilters = () => {
    setLeaderboardPage(0);
    if (selectedDrawId) {
      loadLeaderboard(selectedDrawId, leaderboardFilters.packageId || undefined);
    }
  };

  // Clear leaderboard filters
  const clearLeaderboardFilters = () => {
    setLeaderboardFilters({ packageId: "", search: "" });
    setLeaderboardPage(0);
  };

  // Format money
  const formatMoney = (amount: number | null) => {
    if (amount === null) return "—";
    return `₦${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Render access denied
  const renderAccessDenied = () => (
    <div className="bg-card border border-border rounded-xl p-12 text-center">
      <div className="max-w-md mx-auto space-y-4">
        <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mx-auto">
          <X size={32} className="text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold">No access to this report</h3>
        <p className="text-sm text-muted-foreground">
          You don't have permission to view the Draws report.
        </p>
      </div>
    </div>
  );

  // ============================================================================
  // Level 1: Draws List
  // ============================================================================

  if (viewLevel === "list") {
    if (listError === "access_denied") {
      return renderAccessDenied();
    }

    return (
      <div className="space-y-4">
        {/* Level 1 Header with Download */}
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Draws List</h2>
          <DownloadMenu
            endpoint="/admin/reports/raffles/draws"
            filters={{
              from: listFilters.from,
              to: listFilters.to,
              status: listFilters.status,
              search: listFilters.search,
            }}
            screenLabel="draws"
          />
        </div>

        {/* Filters */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-muted-foreground" />
              <h3 className="text-sm font-semibold">Filters</h3>
            </div>
            <p className="text-xs text-muted-foreground">Times are WAT</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block">Draw date from</label>
              <input
                type="date"
                value={listFilters.from}
                onChange={(e) => setListFilters({ ...listFilters, from: e.target.value })}
                className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block">Draw date to</label>
              <input
                type="date"
                value={listFilters.to}
                onChange={(e) => setListFilters({ ...listFilters, to: e.target.value })}
                className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block">Status</label>
              <select
                value={listFilters.status}
                onChange={(e) => setListFilters({ ...listFilters, status: e.target.value as "" | "ACTIVE" | "CLOSED" })}
                className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
              >
                <option value="">All</option>
                <option value="ACTIVE">Active</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block">Search</label>
              <input
                type="text"
                value={listFilters.search}
                onChange={(e) => setListFilters({ ...listFilters, search: e.target.value })}
                placeholder="Draw code or prize"
                className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
              />
            </div>
          </div>

          {/* Active Filters */}
          {(listFilters.from || listFilters.to || listFilters.status || listFilters.search) && (
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs text-muted-foreground">Active filters:</span>
              {listFilters.from && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                  From: {formatDate(listFilters.from)}
                  <X size={14} className="cursor-pointer hover:text-foreground" onClick={() => setListFilters({ ...listFilters, from: "" })} />
                </span>
              )}
              {listFilters.to && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                  To: {formatDate(listFilters.to)}
                  <X size={14} className="cursor-pointer hover:text-foreground" onClick={() => setListFilters({ ...listFilters, to: "" })} />
                </span>
              )}
              {listFilters.status && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                  Status: {listFilters.status}
                  <X size={14} className="cursor-pointer hover:text-foreground" onClick={() => setListFilters({ ...listFilters, status: "" })} />
                </span>
              )}
              {listFilters.search && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-secondary text-xs">
                  Search: {listFilters.search}
                  <X size={14} className="cursor-pointer hover:text-foreground" onClick={() => setListFilters({ ...listFilters, search: "" })} />
                </span>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <Button onClick={applyListFilters} size="sm">Apply Filters</Button>
            <Button onClick={clearListFilters} variant="outline" size="sm">Clear filters</Button>
          </div>
        </div>

        {/* Error */}
        {listError && listError !== "access_denied" && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-destructive text-sm">{listError}</p>
              <Button variant="outline" size="sm" onClick={loadDrawsList}>Retry</Button>
            </div>
          </div>
        )}

        {/* Loading */}
        {listLoading && <DataTableSkeleton rows={5} columns={8} />}

        {/* Table */}
        {!listLoading && listData && listData.draws.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {listData.total.toLocaleString()} draw{listData.total !== 1 ? "s" : ""}
              </p>
            </div>

            <DataTableContainer>
              <DataTableHeader>
                <DataTableRow>
                  <DataTableHead>Draw</DataTableHead>
                  <DataTableHead>Status</DataTableHead>
                  <DataTableHead>Starts</DataTableHead>
                  <DataTableHead>Ends</DataTableHead>
                  <DataTableHead>Draw date</DataTableHead>
                  <DataTableHead align="right">Entries</DataTableHead>
                  <DataTableHead>Winners</DataTableHead>
                  <DataTableHead> </DataTableHead>
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {listData.draws.map((draw) => (
                  <DataTableRow 
                    key={draw.drawId} 
                    onClick={() => openPlanSplit(draw.drawId)}
                    className="cursor-pointer hover:bg-secondary/30"
                  >
                    <DataTableCell>
                      <DataTableCellStack
                        primary={draw.prizeName}
                        secondary={<span className="font-mono">{draw.raffleCode}</span>}
                      />
                    </DataTableCell>
                    <DataTableCell>
                      <StatusBadge status={draw.status} />
                    </DataTableCell>
                    <DataTableCell className="text-muted-foreground">{formatDate(draw.startsOn)}</DataTableCell>
                    <DataTableCell className="text-muted-foreground">{formatDate(draw.endsOn)}</DataTableCell>
                    <DataTableCell className="text-muted-foreground font-medium">{formatDate(draw.drawDate)}</DataTableCell>
                    <DataTableCell align="right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openPlanSplit(draw.drawId);
                        }}
                        className="font-medium text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary rounded px-2 py-1"
                      >
                        {draw.entries.toLocaleString()}
                      </button>
                    </DataTableCell>
                    <DataTableCell>
                      {draw.winnersSelected ? (
                        <span className="text-xs font-medium text-success">Picked</span>
                      ) : (
                        <span className="text-xs font-medium text-muted-foreground">Not picked</span>
                      )}
                    </DataTableCell>
                    <DataTableCell>
                      <ChevronRight size={16} className="text-muted-foreground" />
                    </DataTableCell>
                  </DataTableRow>
                ))}
              </DataTableBody>
            </DataTableContainer>

            {/* Pagination */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {listPage + 1}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setListPage(p => Math.max(0, p - 1))}
                  disabled={listPage === 0}
                >
                  <ChevronLeft size={16} />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setListPage(p => p + 1)}
                  disabled={listData.draws.length < listPageSize}
                >
                  Next
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          </>
        )}

        {/* Empty */}
        {!listLoading && listData && listData.draws.length === 0 && (
          <DataTableEmpty
            message="No draws found matching your filters."
            icon={<Trophy size={32} className="text-muted-foreground" />}
            action={<Button onClick={clearListFilters} variant="outline" size="sm">Clear filters</Button>}
          />
        )}
      </div>
    );
  }

  // Level 2 and 3 content continues...

  // ============================================================================
  // Level 2: Plan Split
  // ============================================================================

  if (viewLevel === "plan-split") {
    if (planSplitError === "access_denied") {
      return renderAccessDenied();
    }

    // 409 error - old ticket draw
    if (is409Error) {
      return (
        <div className="space-y-4">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm">
            <button onClick={backToList} className="text-primary hover:underline">
              Draws
            </button>
            <ChevronRight size={14} className="text-muted-foreground" />
            <span className="text-muted-foreground">
              {selectedDraw?.prizeName || "Draw"} ({selectedDraw?.raffleCode || selectedDrawId})
            </span>
          </div>

          {/* Info panel */}
          <div className="bg-card border border-border rounded-xl p-8 text-center">
            <div className="max-w-lg mx-auto space-y-3">
              <div className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center mx-auto">
                <Info size={24} className="text-muted-foreground" />
              </div>
              <h3 className="text-base font-semibold">No play period available</h3>
              <p className="text-sm text-muted-foreground">
                This draw has no play period (older ticket draw), so there is no plan breakdown.
              </p>
              <Button onClick={backToList} variant="outline" size="sm">
                Back to draws
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Breadcrumb and Download */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <button onClick={backToList} className="text-primary hover:underline">
              Draws
            </button>
            <ChevronRight size={14} className="text-muted-foreground" />
            <span className="text-muted-foreground">
              {selectedDraw?.prizeName || planSplitData?.draw.prizeName} ({selectedDraw?.raffleCode || planSplitData?.draw.raffleCode})
            </span>
          </div>
          {!planSplitLoading && planSplitData && (
            <DownloadMenu
              endpoint={`/admin/reports/raffles/draws/${selectedDrawId}/plans`}
              filters={{}}
              screenLabel="draw-plan-split"
            />
          )}
        </div>

        {/* Loading */}
        {planSplitLoading && <DataTableSkeleton rows={3} columns={9} />}

        {/* Error */}
        {planSplitError && planSplitError !== "access_denied" && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-destructive text-sm">{planSplitError}</p>
              <Button variant="outline" size="sm" onClick={() => selectedDrawId && loadPlanSplit(selectedDrawId)}>
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* Content */}
        {!planSplitLoading && planSplitData && (
          <>
            {/* Header Card */}
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">{planSplitData.draw.prizeName}</h2>
                  <p className="text-sm text-muted-foreground font-mono">{planSplitData.draw.raffleCode}</p>
                </div>
                <StatusBadge status={planSplitData.draw.status} />
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Starts: </span>
                  <span className="font-medium">{formatDate(planSplitData.draw.startsOn)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">→</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Ends: </span>
                  <span className="font-medium">{formatDate(planSplitData.draw.endsOn)}</span>
                </div>
                <div className="ml-auto">
                  <span className="text-muted-foreground">Draw date: </span>
                  <span className="font-medium">{formatDate(planSplitData.draw.drawDate)}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Figures as of {formatDateTime(planSplitData.asOf)}
              </p>
            </div>

            {/* Summary Tiles */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-card border border-border rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Users size={16} className="text-muted-foreground" />
                  <p className="text-xs text-muted-foreground uppercase">Players</p>
                </div>
                <p className="text-xl font-bold tabular-nums">{planSplitData.totals.players.toLocaleString()}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Gamepad2 size={16} className="text-muted-foreground" />
                  <p className="text-xs text-muted-foreground uppercase">Games</p>
                </div>
                <p className="text-xl font-bold tabular-nums">{planSplitData.totals.games.toLocaleString()}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2">
                  <CreditCard size={16} className="text-muted-foreground" />
                  <p className="text-xs text-muted-foreground uppercase">Subscriptions sold</p>
                </div>
                <p className="text-xl font-bold tabular-nums">{planSplitData.totals.subscriptionsSold.toLocaleString()}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp size={16} className="text-muted-foreground" />
                  <p className="text-xs text-muted-foreground uppercase">Inflow</p>
                </div>
                <p className="text-xl font-bold tabular-nums">{formatMoney(planSplitData.totals.inflow)}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-3 col-span-2 md:col-span-1">
                <p className="text-xs text-muted-foreground uppercase mb-2">Fulfilled income</p>
                <p className="text-xl font-bold tabular-nums">{formatMoney(planSplitData.totals.fulfilledIncome)}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-3 col-span-2 md:col-span-1">
                <p className="text-xs text-muted-foreground uppercase mb-2">Unused income</p>
                <p className="text-xl font-bold tabular-nums">{formatMoney(planSplitData.totals.unusedIncome)}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-3 col-span-2 md:col-span-1">
                <p className="text-xs text-muted-foreground uppercase mb-2">Total earned</p>
                <p className="text-xl font-bold tabular-nums">{formatMoney(planSplitData.totals.totalEarned)}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-3 col-span-2 md:col-span-1">
                <p className="text-xs text-muted-foreground uppercase mb-2">Revenue per game</p>
                <p className="text-xl font-bold tabular-nums">{formatMoney(planSplitData.totals.revenuePerGame)}</p>
              </div>
            </div>

            {/* Helper text */}
            <div className="bg-secondary/30 border border-border rounded-lg p-3 text-xs text-muted-foreground space-y-1">
              <div className="flex items-start gap-2">
                <Info size={12} className="mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <p><strong>Inflow:</strong> money received during the draw period.</p>
                  <p><strong>Fulfilled income:</strong> what the games played in the period earned (amount paid divided by the plays the plan allows, per game).</p>
                  <p><strong>Unused income:</strong> what is left of a plan's payment when it expires with plays unused.</p>
                  <p><strong>Total earned:</strong> fulfilled plus unused.</p>
                </div>
              </div>
            </div>

            {/* Plans Table or Empty */}
            {planSplitData.plans.length === 0 ? (
              <div className="bg-card border border-border rounded-xl p-8 text-center">
                <p className="text-muted-foreground">No one qualified for this draw yet.</p>
              </div>
            ) : (
              <>
                <DataTableContainer>
                  <DataTableHeader>
                    <DataTableRow>
                      <DataTableHead>Plan</DataTableHead>
                      <DataTableHead align="right">Entries</DataTableHead>
                      <DataTableHead align="right">Games</DataTableHead>
                      <DataTableHead align="right">Subscriptions sold</DataTableHead>
                      <DataTableHead align="right">Inflow</DataTableHead>
                      <DataTableHead align="right">Fulfilled income</DataTableHead>
                      <DataTableHead align="right">Unused income</DataTableHead>
                      <DataTableHead align="right">Total earned</DataTableHead>
                      <DataTableHead align="right">Revenue per game</DataTableHead>
                    </DataTableRow>
                  </DataTableHeader>
                  <DataTableBody>
                    {planSplitData.plans.map((plan) => (
                      <DataTableRow key={plan.packageId}>
                        <DataTableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{plan.packageName}</span>
                            <Badge className="text-[10px] px-1.5">
                              {plan.playLimited ? "Limited" : "Unlimited"}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{plan.durationDays} days</p>
                        </DataTableCell>
                        <DataTableCell align="right">
                          <button
                            onClick={() => openLeaderboard(planSplitData.draw.drawId, plan.packageId)}
                            className="font-medium text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary rounded px-2 py-1"
                          >
                            {plan.entries.toLocaleString()}
                          </button>
                        </DataTableCell>
                        <DataTableCell align="right" className="tabular-nums">{plan.games.toLocaleString()}</DataTableCell>
                        <DataTableCell align="right" className="tabular-nums">{plan.subscriptionsSold.toLocaleString()}</DataTableCell>
                        <DataTableCell align="right" className="tabular-nums font-medium">{formatMoney(plan.inflow)}</DataTableCell>
                        <DataTableCell align="right" className="tabular-nums">{formatMoney(plan.fulfilledIncome)}</DataTableCell>
                        <DataTableCell align="right" className="tabular-nums">{formatMoney(plan.unusedIncome)}</DataTableCell>
                        <DataTableCell align="right" className="tabular-nums font-medium">{formatMoney(plan.totalEarned)}</DataTableCell>
                        <DataTableCell align="right" className="tabular-nums">{formatMoney(plan.revenuePerGame)}</DataTableCell>
                      </DataTableRow>
                    ))}
                    {/* Totals Row */}
                    <DataTableRow className="bg-secondary/30 font-semibold">
                      <DataTableCell>Totals</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{planSplitData.totals.entries.toLocaleString()}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{planSplitData.totals.games.toLocaleString()}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{planSplitData.totals.subscriptionsSold.toLocaleString()}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{formatMoney(planSplitData.totals.inflow)}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{formatMoney(planSplitData.totals.fulfilledIncome)}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{formatMoney(planSplitData.totals.unusedIncome)}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{formatMoney(planSplitData.totals.totalEarned)}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{formatMoney(planSplitData.totals.revenuePerGame)}</DataTableCell>
                    </DataTableRow>
                  </DataTableBody>
                </DataTableContainer>

                {/* Footnote */}
                <p className="text-xs text-muted-foreground">
                  A player who used two plans counts under both, so plan entries can add up to more than the draw's total.
                </p>

                {/* Full Leaderboard Button */}
                <div className="flex justify-center">
                  <Button onClick={() => openLeaderboard(planSplitData.draw.drawId)} variant="outline">
                    View full leaderboard
                  </Button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    );
  }

  // ============================================================================
  // Level 3: Leaderboard
  // ============================================================================

  if (viewLevel === "leaderboard") {
    if (leaderboardError === "access_denied") {
      return renderAccessDenied();
    }

    const selectedPackage = leaderboardFilters.packageId
      ? planSplitData?.plans.find(p => p.packageId === leaderboardFilters.packageId)
      : null;

    return (
      <div className="space-y-4">
        {/* Breadcrumb and Download */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm flex-wrap">
            <button onClick={backToList} className="text-primary hover:underline">
              Draws
            </button>
            <ChevronRight size={14} className="text-muted-foreground" />
            <button onClick={backToPlanSplit} className="text-primary hover:underline">
              {selectedDraw?.prizeName || leaderboardData?.draw.prizeName}
            </button>
            <ChevronRight size={14} className="text-muted-foreground" />
            <span className="text-muted-foreground">
              {selectedPackage?.packageName || leaderboardData?.packageName || "All plans"}
            </span>
          </div>
          {!leaderboardLoading && leaderboardData && (
            <DownloadMenu
              endpoint={`/admin/reports/raffles/draws/${selectedDrawId}/leaderboard`}
              filters={{
                packageId: leaderboardFilters.packageId,
                search: leaderboardFilters.search,
              }}
              screenLabel="draw-leaderboard"
            />
          )}
        </div>

        {/* Filters */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-muted-foreground" />
            <h3 className="text-sm font-semibold">Filters</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block">Search</label>
              <input
                type="text"
                value={leaderboardFilters.search}
                onChange={(e) => setLeaderboardFilters({ ...leaderboardFilters, search: e.target.value })}
                placeholder="Name, email or phone"
                className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block">Plan</label>
              <select
                value={leaderboardFilters.packageId}
                onChange={(e) => setLeaderboardFilters({ ...leaderboardFilters, packageId: e.target.value })}
                className="w-full px-3 h-9 text-sm rounded border border-border bg-background"
              >
                <option value="">All plans</option>
                {planSplitData?.plans.map((plan) => (
                  <option key={plan.packageId} value={plan.packageId}>{plan.packageName}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={applyLeaderboardFilters} size="sm">Apply Filters</Button>
            <Button onClick={clearLeaderboardFilters} variant="outline" size="sm">Clear filters</Button>
          </div>
        </div>

        {/* Error */}
        {leaderboardError && leaderboardError !== "access_denied" && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-destructive text-sm">{leaderboardError}</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => selectedDrawId && loadLeaderboard(selectedDrawId, leaderboardFilters.packageId || undefined)}
              >
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* Loading */}
        {leaderboardLoading && <DataTableSkeleton rows={5} columns={8} />}

        {/* Table */}
        {!leaderboardLoading && leaderboardData && leaderboardData.entries.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {leaderboardData.total.toLocaleString()} player{leaderboardData.total !== 1 ? "s" : ""}
              </p>
              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground">Page size:</label>
                <select
                  value={leaderboardPageSize}
                  onChange={(e) => {
                    setLeaderboardPageSize(Number(e.target.value));
                    setLeaderboardPage(0);
                  }}
                  className="px-2 h-8 text-sm rounded border border-border bg-background"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={200}>200</option>
                </select>
              </div>
            </div>

            <DataTableContainer>
              <DataTableHeader>
                <DataTableRow>
                  <DataTableHead align="right">Rank</DataTableHead>
                  <DataTableHead>Player</DataTableHead>
                  <DataTableHead>Phone</DataTableHead>
                  <DataTableHead align="right">Points</DataTableHead>
                  <DataTableHead align="right">Correct answers</DataTableHead>
                  <DataTableHead align="right">Games</DataTableHead>
                  <DataTableHead>Last played</DataTableHead>
                  <DataTableHead>Winner</DataTableHead>
                </DataTableRow>
              </DataTableHeader>
              <DataTableBody>
                {leaderboardData.entries.map((entry) => {
                  const isTopThree = entry.rank <= 3;
                  const isWinner = entry.winnerTier !== null;
                  
                  return (
                    <DataTableRow 
                      key={entry.subscriberId}
                      className={isWinner ? "bg-green-500/5" : isTopThree ? "bg-secondary/30" : ""}
                    >
                      <DataTableCell align="right" className="tabular-nums font-semibold">
                        {entry.rank}
                      </DataTableCell>
                      <DataTableCell>
                        <DataTableCellStack
                          primary={entry.name}
                          secondary={entry.email}
                        />
                      </DataTableCell>
                      <DataTableCell className="text-muted-foreground">{entry.phoneNumber}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums font-semibold">{entry.points.toLocaleString()}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{entry.correctAnswers.toLocaleString()}</DataTableCell>
                      <DataTableCell align="right" className="tabular-nums">{entry.games.toLocaleString()}</DataTableCell>
                      <DataTableCell className="text-muted-foreground">
                        {formatDateTime(entry.lastCompletedAt)}
                      </DataTableCell>
                      <DataTableCell>
                        {entry.winnerTier ? (
                          <div className="flex items-center gap-1.5">
                            <Trophy size={14} className="text-amber-500" />
                            <span className="text-xs font-medium">{entry.winnerTier}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </DataTableCell>
                    </DataTableRow>
                  );
                })}
              </DataTableBody>
            </DataTableContainer>

            {/* Pagination */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {leaderboardPage + 1}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLeaderboardPage(p => Math.max(0, p - 1))}
                  disabled={leaderboardPage === 0}
                >
                  <ChevronLeft size={16} />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLeaderboardPage(p => p + 1)}
                  disabled={leaderboardData.entries.length < leaderboardPageSize}
                >
                  Next
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          </>
        )}

        {/* Empty */}
        {!leaderboardLoading && leaderboardData && leaderboardData.entries.length === 0 && (
          <DataTableEmpty
            message="No players found matching your filters."
            icon={<Users size={32} className="text-muted-foreground" />}
            action={<Button onClick={clearLeaderboardFilters} variant="outline" size="sm">Clear filters</Button>}
          />
        )}
      </div>
    );
  }

  return null;
}
