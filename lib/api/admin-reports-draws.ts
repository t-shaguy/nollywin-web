/**
 * Admin Reports - Draws API
 * 
 * Three-level draws report:
 * Level 1: Draws list
 * Level 2: Draw split by plan  
 * Level 3: Leaderboard
 */

import { adminApiClient } from "./admin-client";

// ============================================================================
// Level 1: Draws List
// ============================================================================

export interface DrawListItem {
  drawId: string;
  raffleCode: string;
  prizeName: string;
  status: "ACTIVE" | "CLOSED";
  pointsBased: boolean;
  startsOn: string; // Plain date YYYY-MM-DD
  endsOn: string;   // Plain date YYYY-MM-DD
  drawDate: string; // Plain date YYYY-MM-DD
  entries: number;
  winnersSelected: boolean;
}

export interface DrawsListResponse {
  draws: DrawListItem[];
  page: number;
  size: number;
  total: number;
}

export interface DrawsListFilters {
  from?: string;      // Plain date YYYY-MM-DD
  to?: string;        // Plain date YYYY-MM-DD
  status?: "ACTIVE" | "CLOSED";
  search?: string;    // Draw code or prize name
  page?: number;      // 0-based
  size?: number;      // Max 200
}

export async function getDrawsList(filters: DrawsListFilters = {}): Promise<DrawsListResponse> {
  const params: Record<string, string> = {};
  
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;
  if (filters.status) params.status = filters.status;
  if (filters.search) params.search = filters.search;
  if (filters.page !== undefined) params.page = filters.page.toString();
  if (filters.size !== undefined) params.size = filters.size.toString();
  
  const queryString = new URLSearchParams(params).toString();
  const endpoint = `/api/v1/admin/reports/raffles/draws${queryString ? `?${queryString}` : ""}`;
  
  return adminApiClient<DrawsListResponse>(endpoint, {
    method: "GET",
  });
}

// ============================================================================
// Level 2: Draw Split by Plan
// ============================================================================

export interface PlanBreakdown {
  packageId: string;
  packageName: string;
  durationDays: number;
  playLimited: boolean;
  entries: number;
  games: number;
  subscriptionsSold: number;
  inflow: number;
  fulfilledIncome: number;
  unusedIncome: number;
  totalEarned: number;
  revenuePerGame: number | null; // null when games = 0
}

export interface DrawPlanTotals {
  entries: number;
  players: number;
  games: number;
  subscriptionsSold: number;
  inflow: number;
  fulfilledIncome: number;
  unusedIncome: number;
  totalEarned: number;
  revenuePerGame: number | null;
}

export interface DrawPlanSplitResponse {
  draw: DrawListItem;
  periodStart: string;  // ISO UTC
  periodEnd: string;    // ISO UTC, exclusive (endsOn + 1 day, 00:00Z)
  asOf: string;         // ISO UTC
  plans: PlanBreakdown[];
  totals: DrawPlanTotals;
}

export async function getDrawPlanSplit(drawId: string): Promise<DrawPlanSplitResponse> {
  return adminApiClient<DrawPlanSplitResponse>(
    `/api/v1/admin/reports/raffles/draws/${drawId}/plans`,
    { method: "GET" }
  );
}

// ============================================================================
// Level 3: Leaderboard
// ============================================================================

export interface LeaderboardEntry {
  rank: number;
  subscriberId: string;
  name: string;
  phoneNumber: string;
  email: string;
  points: number;
  correctAnswers: number;
  games: number;
  lastCompletedAt: string; // ISO UTC
  winnerTier: string | null;
}

export interface DrawLeaderboardResponse {
  draw: DrawListItem;
  packageId: string | null;
  packageName: string | null;
  page: number;
  size: number;
  total: number;
  entries: LeaderboardEntry[];
}

export interface LeaderboardFilters {
  packageId?: string; // Omit for whole draw
  search?: string;    // Email, name, or phone
  page?: number;      // 0-based
  size?: number;
}

export async function getDrawLeaderboard(
  drawId: string,
  filters: LeaderboardFilters = {}
): Promise<DrawLeaderboardResponse> {
  const params: Record<string, string> = {};
  
  if (filters.packageId) params.packageId = filters.packageId;
  if (filters.search) params.search = filters.search;
  if (filters.page !== undefined) params.page = filters.page.toString();
  if (filters.size !== undefined) params.size = filters.size.toString();
  
  const queryString = new URLSearchParams(params).toString();
  const endpoint = `/api/v1/admin/reports/raffles/draws/${drawId}/leaderboard${queryString ? `?${queryString}` : ""}`;
  
  return adminApiClient<DrawLeaderboardResponse>(endpoint, { method: "GET" });
}
