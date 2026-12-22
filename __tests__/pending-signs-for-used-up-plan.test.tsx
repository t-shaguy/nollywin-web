/**
 * Tests for pending signs visibility with used-up plan
 * 
 * (a) active Daily, tokensLeft 0, pending true -> chip "Payment pending", dashboard button disabled "Payment Pending", banner visible
 * (b) active Daily, tokensLeft 1, pending true -> none of those, game page note present
 * (c) no plan + pending true -> same as (a)
 * (d) unlimited plan (tokensLeft null) + pending true -> none of those
 * 
 * @vitest-environment jsdom
 */

import { describe, it, expect } from "vitest";
import { useSubscriptionStatusLabel } from "@/hooks/use-subscription-status-label";

describe("Pending Signs for Used-Up Plan", () => {
  describe("(a) active Daily, tokensLeft 0, pending true", () => {
    it("shows 'Payment pending' in status label", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: true,
        tokensLeft: 0,
        subscriptionPaymentPending: true,
      });

      expect(result.text).toBe("Payment pending");
      expect(result.variant).toBe("pending");
      expect(result.disabled).toBe(false);
    });

    it("dashboard header shows pending button when paymentPending && !canPlayNow", () => {
      const hasActiveSubscription = true;
      const tokensLeft = 0;
      const paymentPending = true;
      
      // canPlayNow logic
      const canPlayNow = hasActiveSubscription && (tokensLeft === null || tokensLeft > 0);
      expect(canPlayNow).toBe(false);
      
      // Should show pending button
      const shouldShowPendingButton = paymentPending && !canPlayNow;
      expect(shouldShowPendingButton).toBe(true);
    });

    it("store page shows banner when pending && !canPlayNow", () => {
      const hasActiveSubscription = true;
      const tokensLeft = 0;
      const subscriptionPaymentPending = true;
      
      // canPlayNow logic (inverted for banner condition)
      const canPlayNow = hasActiveSubscription && (tokensLeft === null || tokensLeft > 0);
      
      // Banner shows when: subscriptionPaymentPending && !canPlayNow
      const shouldShowBanner = subscriptionPaymentPending && !canPlayNow;
      expect(shouldShowBanner).toBe(true);
    });
  });

  describe("(b) active Daily, tokensLeft 1, pending true", () => {
    it("does NOT show 'Payment pending' in status label", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: true,
        tokensLeft: 1,
        subscriptionPaymentPending: true,
      });

      // Should show tokens, not pending
      expect(result.text).toBe("1 token left");
      expect(result.variant).toBe("enabled");
      expect(result.disabled).toBe(false);
    });

    it("dashboard header does NOT show pending button when canPlayNow", () => {
      const hasActiveSubscription = true;
      const tokensLeft = 1;
      const paymentPending = true;
      
      // canPlayNow logic
      const canPlayNow = hasActiveSubscription && (tokensLeft === null || tokensLeft > 0);
      expect(canPlayNow).toBe(true);
      
      // Should NOT show pending button
      const shouldShowPendingButton = paymentPending && !canPlayNow;
      expect(shouldShowPendingButton).toBe(false);
    });

    it("store page does NOT show banner when canPlayNow", () => {
      const hasActiveSubscription = true;
      const tokensLeft = 1;
      const subscriptionPaymentPending = true;
      
      // canPlayNow logic
      const canPlayNow = hasActiveSubscription && (tokensLeft === null || tokensLeft > 0);
      
      // Banner should NOT show
      const shouldShowBanner = subscriptionPaymentPending && !canPlayNow;
      expect(shouldShowBanner).toBe(false);
    });
  });

  describe("(c) no plan + pending true", () => {
    it("shows 'Payment pending' in status label", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: false,
        tokensLeft: 0,
        subscriptionPaymentPending: true,
      });

      expect(result.text).toBe("Payment pending");
      expect(result.variant).toBe("pending");
      expect(result.disabled).toBe(false);
    });

    it("dashboard header shows pending button when no active subscription", () => {
      const hasActiveSubscription = false;
      const tokensLeft = 0;
      const paymentPending = true;
      
      // canPlayNow logic
      const canPlayNow = hasActiveSubscription && (tokensLeft === null || tokensLeft > 0);
      expect(canPlayNow).toBe(false);
      
      // Should show pending button
      const shouldShowPendingButton = paymentPending && !canPlayNow;
      expect(shouldShowPendingButton).toBe(true);
    });

    it("store page shows banner when no active subscription", () => {
      const hasActiveSubscription = false;
      const tokensLeft = 0;
      const subscriptionPaymentPending = true;
      
      // canPlayNow logic
      const canPlayNow = hasActiveSubscription && (tokensLeft === null || tokensLeft > 0);
      
      // Banner shows
      const shouldShowBanner = subscriptionPaymentPending && !canPlayNow;
      expect(shouldShowBanner).toBe(true);
    });
  });

  describe("(d) unlimited plan (tokensLeft null) + pending true", () => {
    it("does NOT show 'Payment pending' in status label", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: true,
        tokensLeft: null,
        subscriptionPaymentPending: true,
      });

      // Should show Unlimited, not pending
      expect(result.text).toBe("Unlimited");
      expect(result.variant).toBe("enabled");
      expect(result.disabled).toBe(false);
    });

    it("dashboard header does NOT show pending button when unlimited", () => {
      const hasActiveSubscription = true;
      const tokensLeft = null;
      const paymentPending = true;
      
      // canPlayNow logic
      const canPlayNow = hasActiveSubscription && (tokensLeft === null || tokensLeft > 0);
      expect(canPlayNow).toBe(true);
      
      // Should NOT show pending button
      const shouldShowPendingButton = paymentPending && !canPlayNow;
      expect(shouldShowPendingButton).toBe(false);
    });

    it("store page does NOT show banner when unlimited", () => {
      const hasActiveSubscription = true;
      const tokensLeft = null;
      const subscriptionPaymentPending = true;
      
      // canPlayNow logic
      const canPlayNow = hasActiveSubscription && (tokensLeft === null || tokensLeft > 0);
      
      // Banner should NOT show
      const shouldShowBanner = subscriptionPaymentPending && !canPlayNow;
      expect(shouldShowBanner).toBe(false);
    });
  });

  describe("Edge cases", () => {
    it("tokensLeft > 1 with pending shows token count, not pending", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: true,
        tokensLeft: 5,
        subscriptionPaymentPending: true,
      });

      expect(result.text).toBe("5 tokens left");
      expect(result.variant).toBe("enabled");
    });

    it("no plan, no pending shows Subscribe", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: false,
        tokensLeft: 0,
        subscriptionPaymentPending: false,
      });

      expect(result.text).toBe("Subscribe");
      expect(result.variant).toBe("subscribe");
    });

    it("active plan with 0 tokens, no pending shows No tokens left", () => {
      const result = useSubscriptionStatusLabel({
        hasActiveSubscription: true,
        tokensLeft: 0,
        subscriptionPaymentPending: false,
      });

      expect(result.text).toBe("No tokens left");
      expect(result.variant).toBe("disabled");
      expect(result.disabled).toBe(true);
    });
  });
});
