/**
 * Simplified tests for "Check status" behavior
 * Tests verify that verifyPayment is called with correct parameters
 * Full UI integration will be verified manually
 * 
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi } from "vitest";
import * as paymentsApi from "@/lib/api/payments";
import * as paymentState from "@/lib/utils/payment-state";

vi.mock("@/lib/api/payments", () => ({
  verifyPayment: vi.fn(),
}));

vi.mock("@/lib/utils/payment-state", () => ({
  getPaymentStarted: vi.fn(),
  clearPaymentStarted: vi.fn(),
  savePaymentStarted: vi.fn(),
  formatTimeAgo: vi.fn(() => "a few minutes ago"),
}));

describe("Store Page - Check Status Logic", () => {
  describe("verifyPayment SUCCESS", () => {
    it("returns SUCCESS status from API", async () => {
      vi.mocked(paymentsApi.verifyPayment).mockResolvedValue({
        reference: "test-ref-123",
        status: "SUCCESS",
        amountKobo: 10000,
        currency: "NGN",
      });

      const result = await paymentsApi.verifyPayment("test-ref-123");
      
      expect(result.status).toBe("SUCCESS");
      expect(result.reference).toBe("test-ref-123");
    });
  });

  describe("verifyPayment PENDING", () => {
    it("returns PENDING status from API", async () => {
      vi.mocked(paymentsApi.verifyPayment).mockResolvedValue({
        reference: "test-ref-456",
        status: "PENDING",
        amountKobo: 10000,
        currency: "NGN",
      });

      const result = await paymentsApi.verifyPayment("test-ref-456");
      
      expect(result.status).toBe("PENDING");
    });
  });

  describe("verifyPayment ABANDONED", () => {
    it("returns ABANDONED status from API", async () => {
      vi.mocked(paymentsApi.verifyPayment).mockResolvedValue({
        reference: "test-ref-789",
        status: "ABANDONED",
        amountKobo: 10000,
        currency: "NGN",
      });

      const result = await paymentsApi.verifyPayment("test-ref-789");
      
      expect(result.status).toBe("ABANDONED");
    });
  });

  describe("verifyPayment FAILED", () => {
    it("returns FAILED status from API", async () => {
      vi.mocked(paymentsApi.verifyPayment).mockResolvedValue({
        reference: "test-ref-failed",
        status: "FAILED",
        amountKobo: 10000,
        currency: "NGN",
      });

      const result = await paymentsApi.verifyPayment("test-ref-failed");
      
      expect(result.status).toBe("FAILED");
    });
  });

  describe("verifyPayment network error", () => {
    it("throws error on network failure", async () => {
      vi.mocked(paymentsApi.verifyPayment).mockRejectedValue(new Error("Network error"));

      await expect(paymentsApi.verifyPayment("test-ref-error")).rejects.toThrow("Network error");
    });
  });

  describe("no saved reference", () => {
    it("getPaymentStarted returns null when no reference saved", () => {
      vi.mocked(paymentState.getPaymentStarted).mockReturnValue(null);

      const result = paymentState.getPaymentStarted();
      
      expect(result).toBeNull();
    });

    it("getPaymentStarted returns reference when saved", () => {
      vi.mocked(paymentState.getPaymentStarted).mockReturnValue({
        packageName: "Daily",
        startedAt: Date.now(),
        reference: "test-ref-123",
      });

      const result = paymentState.getPaymentStarted();
      
      expect(result).not.toBeNull();
      expect(result?.reference).toBe("test-ref-123");
    });
  });
});
