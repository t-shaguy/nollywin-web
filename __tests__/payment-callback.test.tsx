/**
 * Payment Callback Tests
 * Tests all payment statuses and polling behavior
 */

import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import PaymentCallbackPage from "@/app/payments/callback/page";
import * as paymentsApi from "@/lib/api/payments";

// Mock Next.js navigation
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
  usePathname: jest.fn(() => "/payments/callback"),
}));

// Mock payments API
jest.mock("@/lib/api/payments");

// Mock payment state utils
jest.mock("@/lib/utils/payment-state", () => ({
  clearPaymentStarted: jest.fn(),
}));

describe("Payment Callback Page", () => {
  let queryClient: QueryClient;
  let mockPush: jest.Mock;
  let mockVerifyPayment: jest.Mock;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    mockPush = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    
    mockVerifyPayment = jest.fn();
    (paymentsApi.verifyPayment as jest.Mock) = mockVerifyPayment;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const renderPage = (params: Record<string, string | null>) => {
    (useSearchParams as jest.Mock).mockReturnValue({
      get: (key: string) => params[key] || null,
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <PaymentCallbackPage />
      </QueryClientProvider>
    );
  };

  it("SUCCESS status shows Payment Confirmed", async () => {
    mockVerifyPayment.mockResolvedValue({
      reference: "ref_123",
      status: "SUCCESS",
      amountKobo: 50000,
      currency: "NGN",
    });

    renderPage({ reference: "ref_123" });

    await waitFor(() => {
      expect(screen.getByText("Payment Confirmed!")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: /go to home/i })).toBeInTheDocument();
  });

  it("FAILED status shows Payment Failed with Try Again", async () => {
    mockVerifyPayment.mockResolvedValue({
      reference: "ref_123",
      status: "FAILED",
      amountKobo: 50000,
      currency: "NGN",
    });

    renderPage({ reference: "ref_123" });

    await waitFor(() => {
      expect(screen.getByText("Payment Failed")).toBeInTheDocument();
      expect(screen.getByText(/could not be completed/i)).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("ABANDONED status shows Payment Cancelled", async () => {
    mockVerifyPayment.mockResolvedValue({
      reference: "ref_123",
      status: "ABANDONED",
      amountKobo: 50000,
      currency: "NGN",
    });

    renderPage({ reference: "ref_123" });

    await waitFor(() => {
      expect(screen.getByText("Payment Cancelled")).toBeInTheDocument();
      expect(screen.getByText(/no charge was made/i)).toBeInTheDocument();
    });
  });

  it("?cancelled=true shows Payment Cancelled without calling verify", async () => {
    renderPage({ cancelled: "true" });

    await waitFor(() => {
      expect(screen.getByText("Payment Cancelled")).toBeInTheDocument();
    });

    expect(mockVerifyPayment).not.toHaveBeenCalled();
  });

  it("No reference shows Payment Cancelled without calling verify", async () => {
    renderPage({});

    await waitFor(() => {
      expect(screen.getByText("Payment Cancelled")).toBeInTheDocument();
    });

    expect(mockVerifyPayment).not.toHaveBeenCalled();
  });

  it("PENDING status polls up to 3 times then shows pending message", async () => {
    mockVerifyPayment.mockResolvedValue({
      reference: "ref_123",
      status: "PENDING",
      amountKobo: 50000,
      currency: "NGN",
    });

    jest.useFakeTimers();
    renderPage({ reference: "ref_123" });

    // Initial call
    await waitFor(() => {
      expect(mockVerifyPayment).toHaveBeenCalledTimes(1);
    });

    // Poll 1 (after 3s)
    jest.advanceTimersByTime(3000);
    await waitFor(() => {
      expect(mockVerifyPayment).toHaveBeenCalledTimes(2);
    });

    // Poll 2 (after 3s)
    jest.advanceTimersByTime(3000);
    await waitFor(() => {
      expect(mockVerifyPayment).toHaveBeenCalledTimes(3);
    });

    // Should show pending message
    await waitFor(() => {
      expect(screen.getByText("Payment Pending")).toBeInTheDocument();
      expect(screen.getByText(/have not received your payment yet/i)).toBeInTheDocument();
    });

    jest.useRealTimers();
  });

  it("Verify error shows pending state with retry button", async () => {
    mockVerifyPayment.mockRejectedValue(new Error("Network error"));

    renderPage({ reference: "ref_123" });

    await waitFor(() => {
      expect(screen.getByText("Payment Pending")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /retry verification/i })).toBeInTheDocument();
    });
  });

  it("PENDING resolves to SUCCESS after polling", async () => {
    mockVerifyPayment
      .mockResolvedValueOnce({
        reference: "ref_123",
        status: "PENDING",
        amountKobo: 50000,
        currency: "NGN",
      })
      .mockResolvedValueOnce({
        reference: "ref_123",
        status: "SUCCESS",
        amountKobo: 50000,
        currency: "NGN",
      });

    jest.useFakeTimers();
    renderPage({ reference: "ref_123" });

    // Initial call returns PENDING
    await waitFor(() => {
      expect(mockVerifyPayment).toHaveBeenCalledTimes(1);
    });

    // Poll after 3s, returns SUCCESS
    jest.advanceTimersByTime(3000);
    
    await waitFor(() => {
      expect(screen.getByText("Payment Confirmed!")).toBeInTheDocument();
    });

    jest.useRealTimers();
  });
});
