"use client";
import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, XCircle, Loader2, Clock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clearPaymentStarted } from "@/lib/utils/payment-state";
import { verifyPayment, type VerifyPaymentResponse } from "@/lib/api/payments";
import { type PlayerDashboard } from "@/lib/api/auth";

type Status = "verifying" | "success" | "failed" | "abandoned" | "pending";

function PaymentCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("verifying");
  const [message, setMessage] = useState("");
  const [verifyError, setVerifyError] = useState(false);
  
  // Refs for cleanup
  const checkTimerRef = useRef<NodeJS.Timeout | null>(null);
  const checksRemaining = useRef(3);
  const hasVerifiedRef = useRef(false);
  const currentReferenceRef = useRef<string | null>(null);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (checkTimerRef.current) {
        clearTimeout(checkTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handlePaymentVerification = async () => {
      try {
        // Get payment reference from URL
        const reference = searchParams.get("reference");
        const trxref = searchParams.get("trxref");
        const cancelled = searchParams.get("cancelled");
        
        // Use whichever reference parameter Paystack provides
        const paymentRef = reference || trxref;
        
        // Guard: only verify once per mount and per reference
        if (hasVerifiedRef.current && currentReferenceRef.current === paymentRef) {
          return;
        }
        
        hasVerifiedRef.current = true;
        currentReferenceRef.current = paymentRef;
        
        // Check if payment was cancelled or no reference
        if (cancelled === "true" || (!reference && !trxref)) {
          setStatus("abandoned");
          setMessage("Payment cancelled. No charge was made.");
          clearPaymentStarted();
          return;
        }

        if (!paymentRef) {
          setStatus("abandoned");
          setMessage("No payment reference found.");
          clearPaymentStarted();
          return;
        }

        // Call verify payment endpoint
        let verifyResponse: VerifyPaymentResponse;
        try {
          verifyResponse = await verifyPayment(paymentRef);
        } catch (err) {
          // If verify itself errors (network, 401), show pending state with retry
          console.error("Payment verification error:", err);
          setVerifyError(true);
          setStatus("pending");
          setMessage("We have not received your payment yet. If you paid, your plan will update shortly. If you did not pay, no charge was made.");
          return;
        }

        // Handle payment status from backend
        const paymentStatus = verifyResponse.status.toUpperCase();
        
        if (paymentStatus === "SUCCESS") {
          // Refresh dashboard to get updated subscription
          await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          await queryClient.refetchQueries({ queryKey: ["dashboard"] });
          
          setStatus("success");
          setMessage("Payment Confirmed!");
          clearPaymentStarted();
          
          // Invalidate other related queries
          queryClient.invalidateQueries({ queryKey: ["draws", "active"] });
          queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
          return;
        }
        
        if (paymentStatus === "FAILED") {
          setStatus("failed");
          setMessage("Your payment could not be completed. Please try again.");
          clearPaymentStarted();
          return;
        }
        
        if (paymentStatus === "ABANDONED") {
          setStatus("abandoned");
          setMessage("Payment cancelled. No charge was made.");
          clearPaymentStarted();
          return;
        }
        
        if (paymentStatus === "PENDING") {
          // Start polling: check up to 3 times, 3 seconds apart
          startPolling(paymentRef);
          return;
        }
        
        // Unknown status - treat as pending
        startPolling(paymentRef);
        
      } catch (err) {
        console.error("Payment callback error:", err);
        setVerifyError(true);
        setStatus("pending");
        setMessage("We have not received your payment yet. If you paid, your plan will update shortly. If you did not pay, no charge was made.");
      }
    };

    const startPolling = (paymentRef: string) => {
      setStatus("pending");
      checksRemaining.current = 3;
      pollPaymentStatus(paymentRef);
    };

    const pollPaymentStatus = async (paymentRef: string) => {
      if (checksRemaining.current <= 0) {
        // Max checks reached
        setStatus("pending");
        setMessage("We have not received your payment yet. If you paid, your plan will update shortly. If you did not pay, no charge was made.");
        return;
      }

      try {
        // Check payment status
        const verifyResponse = await verifyPayment(paymentRef);
        const paymentStatus = verifyResponse.status.toUpperCase();

        if (paymentStatus === "SUCCESS") {
          // Payment confirmed
          await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          await queryClient.refetchQueries({ queryKey: ["dashboard"] });
          
          setStatus("success");
          setMessage("Payment Confirmed!");
          clearPaymentStarted();
          
          queryClient.invalidateQueries({ queryKey: ["draws", "active"] });
          queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
          return;
        }

        // Still pending, schedule next check
        checksRemaining.current -= 1;
        
        if (checksRemaining.current > 0) {
          checkTimerRef.current = setTimeout(() => {
            pollPaymentStatus(paymentRef);
          }, 3000);
        } else {
          // Max checks reached
          setStatus("pending");
          setMessage("We have not received your payment yet. If you paid, your plan will update shortly. If you did not pay, no charge was made.");
        }
      } catch (err) {
        console.error("Polling error:", err);
        setVerifyError(true);
        setStatus("pending");
        setMessage("We have not received your payment yet. If you paid, your plan will update shortly. If you did not pay, no charge was made.");
      }
    };

    handlePaymentVerification();
  }, [searchParams, queryClient]);

  const handleRetry = () => {
    // Reload the page to retry verification
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <div className="w-full max-w-md">
        <div className="bg-card border border-border rounded-2xl p-8 space-y-6 text-center">
          {/* Status Icon */}
          {status === "verifying" && (
            <div className="h-20 w-20 rounded-full bg-secondary flex items-center justify-center mx-auto">
              <Loader2 size={40} className="text-primary animate-spin" />
            </div>
          )}

          {status === "success" && (
            <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <CheckCircle2 size={40} className="text-primary" />
            </div>
          )}

          {status === "pending" && (
            <div className="h-20 w-20 rounded-full bg-orange-500/10 flex items-center justify-center mx-auto">
              <Clock size={40} className="text-orange-500" />
            </div>
          )}

          {status === "failed" && (
            <div className="h-20 w-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
              <XCircle size={40} className="text-destructive" />
            </div>
          )}

          {status === "abandoned" && (
            <div className="h-20 w-20 rounded-full bg-secondary/50 flex items-center justify-center mx-auto">
              <XCircle size={40} className="text-muted-foreground" />
            </div>
          )}

          {/* Status Text */}
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">
              {status === "verifying" && "Confirming your payment..."}
              {status === "success" && "Payment Confirmed!"}
              {status === "pending" && "Payment Pending"}
              {status === "failed" && "Payment Failed"}
              {status === "abandoned" && "Payment Cancelled"}
            </h1>

            {message && (
              <p className="text-sm text-muted-foreground">
                {message}
              </p>
            )}

            {status === "verifying" && (
              <p className="text-xs text-muted-foreground">
                Checking your payment...
              </p>
            )}
          </div>

          {/* Action Buttons */}
          {status !== "verifying" && (
            <div className="space-y-3">
              {status === "success" ? (
                <Button 
                  onClick={() => router.push("/home")} 
                  className="w-full justify-center"
                >
                  Go to Home
                </Button>
              ) : status === "failed" ? (
                <>
                  <Button 
                    onClick={() => router.push("/store")} 
                    className="w-full justify-center"
                  >
                    Try Again
                  </Button>
                  <Button 
                    onClick={() => router.push("/home")} 
                    variant="outline"
                    className="w-full justify-center"
                  >
                    Go to Home
                  </Button>
                </>
              ) : status === "pending" ? (
                <>
                  {verifyError && (
                    <Button 
                      onClick={handleRetry} 
                      variant="outline"
                      className="w-full justify-center"
                    >
                      <RefreshCw size={16} className="mr-2" />
                      Retry Verification
                    </Button>
                  )}
                  <Button 
                    onClick={() => router.push("/store")} 
                    className="w-full justify-center"
                  >
                    Back to Packages
                  </Button>
                  <Button 
                    onClick={() => router.push("/home")} 
                    variant="outline"
                    className="w-full justify-center"
                  >
                    Go to Home
                  </Button>
                </>
              ) : (
                // Abandoned/Cancelled
                <>
                  <Button 
                    onClick={() => router.push("/store")} 
                    className="w-full justify-center"
                  >
                    Browse Plans
                  </Button>
                  <Button 
                    onClick={() => router.push("/home")} 
                    variant="outline"
                    className="w-full justify-center"
                  >
                    Go to Home
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center px-4 bg-background">
        <div className="w-full max-w-md">
          <div className="bg-card border border-border rounded-2xl p-8 space-y-6 text-center">
            <div className="h-20 w-20 rounded-full bg-secondary flex items-center justify-center mx-auto">
              <Loader2 size={40} className="text-primary animate-spin" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold">Loading...</h1>
            </div>
          </div>
        </div>
      </div>
    }>
      <PaymentCallbackContent />
    </Suspense>
  );
}
