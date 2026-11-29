/**
 * Admin Money Received Reports API
 * 
 * Two endpoints:
 * 1. Income summary (Overview tab)
 * 2. Payment attempts list (Payments tab)
 */

import { adminApiClient } from "./admin-client";

// ============================================================================
// Shared Types
// ============================================================================

export interface BySourceBreakdown {
  key: "WEB" | "AIRTIME" | "USSD";
  amount: number;
  count: number;
  byOrigin: ByOriginBreakdown[];
}

export interface ByOriginBreakdown {
  key: "WEB" | "MOBILE" | "UNKNOWN";
  amount: number;
  count: number;
}

export interface ByProductBreakdown {
  key: "SUBSCRIPTIONS" | "TOKEN_TOPUPS" | "OTHER";
  amount: number;
  count: number;
}

export interface ByPlanBreakdown {
  packageId: string;
  plan: string;
  amount: number;
  count: number;
}

export interface TelcoTotal {
  key: "AIRTIME_AND_USSD";
  amount: number;
  count: number;
  byOrigin: ByOriginBreakdown[];
}

// ============================================================================
// 1. Income Summary (Overview)
// ============================================================================

export interface IncomeSummaryResponse {
  from: string;
  to: string;
  currency: string;
  totalIncome: number;
  paymentCount: number;
  bySource: BySourceBreakdown[];
  telcoTotal: TelcoTotal;
  byOrigin: ByOriginBreakdown[];
  byProduct: ByProductBreakdown[];
  byPlan: ByPlanBreakdown[];
}

export interface IncomeSummaryFilters {
  from: string;  // ISO timestamp with Z (e.g., 2026-11-01T00:00:00Z)
  to: string;    // ISO timestamp with Z
}

export async function getIncomeSummary(
  filters: IncomeSummaryFilters
): Promise<IncomeSummaryResponse> {
  const params = new URLSearchParams();
  params.append("from", filters.from);
  params.append("to", filters.to);
  
  return adminApiClient<IncomeSummaryResponse>(
    `/api/v1/admin/reports/income?${params.toString()}`,
    { method: "GET" }
  );
}

// ============================================================================
// 2. Payment Attempts List (Payments)
// ============================================================================

export type PaymentStatus = "SUCCESS" | "FAILED" | "ABANDONED" | "PENDING";
export type PaymentProduct = "SUBSCRIPTIONS" | "TOKEN_TOPUPS" | "OTHER";
export type PaymentSource = "WEB" | "AIRTIME" | "USSD";
export type OriginChannel = "WEB" | "MOBILE";

export interface PaymentEntry {
  paymentId: string;
  reference: string;
  initiatedAt: string;
  verifiedAt: string | null;
  status: PaymentStatus;
  amount: number;
  currency: string;
  product: PaymentProduct;
  packageId: string | null;
  plan: string | null;
  source: PaymentSource;
  originChannel: OriginChannel;
  subscriberId: string;
  name: string;
  phoneNumber: string;
  email: string;
}

export interface PaymentsByStatus {
  status: PaymentStatus;
  count: number;
  amount: number;
}

export interface PaymentsSummary {
  attempts: number;
  successful: number;
  successRate: number | null;  // null when no attempts, percentage when > 0
  amountCollected: number;
  byStatus: PaymentsByStatus[];
}

export interface PaymentsByPlan {
  key: string;
  packageId: string | null;
  attempts: number;
  successful: number;
  failed: number;
  abandoned: number;
  pending: number;
  successRate: number | null;
  amountCollected: number;
}

export interface PaymentsBySource {
  key: PaymentSource;
  packageId: null;
  attempts: number;
  successful: number;
  failed: number;
  abandoned: number;
  pending: number;
  successRate: number | null;
  amountCollected: number;
}

export interface PaymentsListResponse {
  page: number;
  size: number;
  total: number;
  summary: PaymentsSummary;
  byPlan: PaymentsByPlan[];
  bySource: PaymentsBySource[];
  payments: PaymentEntry[];
}

export interface PaymentsListFilters {
  from: string;      // ISO timestamp with Z
  to: string;        // ISO timestamp with Z
  status?: PaymentStatus;
  packageId?: string;
  product?: PaymentProduct;
  source?: PaymentSource;
  search?: string;   // phone, email, name, or reference
  page?: number;     // 0-based
  size?: number;
}

export async function getPaymentsList(
  filters: PaymentsListFilters
): Promise<PaymentsListResponse> {
  const params: Record<string, string> = {
    from: filters.from,
    to: filters.to,
  };
  
  if (filters.status) params.status = filters.status;
  if (filters.packageId) params.packageId = filters.packageId;
  if (filters.product) params.product = filters.product;
  if (filters.source) params.source = filters.source;
  if (filters.search) params.search = filters.search;
  if (filters.page !== undefined) params.page = filters.page.toString();
  if (filters.size !== undefined) params.size = filters.size.toString();
  
  const queryString = new URLSearchParams(params).toString();
  const endpoint = `/api/v1/admin/reports/income/payments?${queryString}`;
  
  return adminApiClient<PaymentsListResponse>(endpoint, { method: "GET" });
}
