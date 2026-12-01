"use client";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { adminLogin, adminLoginFallback } from "@/lib/api/admin";
import { requestAdminMagicLink } from "@/lib/api/admin";
import { useAdminAuthStore } from "@/store/admin-auth-store";

const adminLoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const magicLinkSchema = z.object({
  email: z.string().email("Invalid email address"),
});

type AdminLoginInput = z.infer<typeof adminLoginSchema>;
type MagicLinkInput = z.infer<typeof magicLinkSchema>;

export function AdminLoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [magicLinkLoading, setMagicLinkLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const setSession = useAdminAuthStore((s) => s.setSession);
  
  // Get returnTo parameter
  const returnTo = searchParams.get('returnTo');

  const { register, handleSubmit, formState: { errors, isSubmitting }, getValues } = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
  });

  const onSubmit = async (data: AdminLoginInput) => {
    setServerError(null);
    setMagicLinkSent(false);
    
    // TEMP: Fallback for checker login until /admin/auth/login accepts AUTH role
    try {
      // Step 1: Try normal admin login
      if (process.env.NODE_ENV === 'development') {
        console.debug('[AdminLogin] Attempting maker login via /admin/auth/login');
      }
      
      const res = await adminLogin({
        email: data.email,
        password: data.password,
      });
      
      if (process.env.NODE_ENV === 'development') {
        console.debug('[AdminLogin] Maker login successful');
      }
      
      // REAL API: accessToken (not admin_token), email (not admin object)
      setSession(res.accessToken, { email: res.email }, res, 'admin');
      
      // Redirect to returnTo or default based on role
      if (returnTo) {
        router.push(decodeURIComponent(returnTo));
      } else {
        const session = useAdminAuthStore.getState().session;
        if (session?.role === 'AUTH') {
          router.push("/admin/change-requests");
        } else {
          router.push("/admin/overview");
        }
      }
      
    } catch (err: any) {
      // Step 2: If 401/403, try checker fallback
      const is401or403 = err?.status === 401 || err?.status === 403;
      
      if (is401or403) {
        if (process.env.NODE_ENV === 'development') {
          console.debug('[AdminLogin] Maker login failed with 401/403, trying checker fallback');
        }
        
        try {
          const fallbackRes = await adminLoginFallback({
            email: data.email,
            password: data.password,
          });
          
          if (process.env.NODE_ENV === 'development') {
            console.debug('[AdminLogin] Checker login successful via fallback');
          }
          
          setSession(fallbackRes.accessToken, { email: fallbackRes.email }, fallbackRes, 'fallback');
          
          // Redirect to returnTo or change-requests
          if (returnTo) {
            router.push(decodeURIComponent(returnTo));
          } else {
            router.push("/admin/change-requests");
          }
          return;
          
        } catch (fallbackErr: any) {
          // If fallback specifically says no admin access, show that
          if (fallbackErr?.message === "This account doesn't have admin access.") {
            setServerError(fallbackErr.message);
            return;
          }
          // Otherwise, show original admin login error
          if (process.env.NODE_ENV === 'development') {
            console.debug('[AdminLogin] Checker fallback failed, showing original error');
          }
        }
      }
      
      // Show original error from admin login attempt
      const errorMessage = err instanceof Error ? err.message : "Couldn't log in. Check your details and try again.";
      setServerError(errorMessage);
    }
  };

  const handleMagicLink = async () => {
    const email = getValues("email");
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setServerError("Please enter a valid email address first");
      return;
    }

    setServerError(null);
    setMagicLinkSent(false);
    setMagicLinkLoading(true);
    
    try {
      await requestAdminMagicLink(email);
      setMagicLinkSent(true);
      setServerError(null);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Failed to send magic link";
      setServerError(errorMessage);
    } finally {
      setMagicLinkLoading(false);
    }
  };

  return (
    <div className="theme-admin min-h-screen bg-black flex items-center justify-center px-4">
      {/* Card Container - Balanced width */}
      <div className="w-full max-w-[440px] bg-[#1A1A1A] rounded-2xl p-7">
        {/* Back Button */}
        <button
          onClick={() => router.push("/")}
          className="text-white/70 hover:text-white transition-colors flex items-center gap-2 text-sm mb-7 min-h-[44px] min-w-[44px] -ml-2 pl-2 pr-4 rounded-lg"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        {/* Logo & Title - Slightly larger */}
        <div className="flex flex-col items-center mb-7">
          <div className="flex items-center justify-center mb-5">
            <Image src="/logo.png" alt="NollyWin" width={180} height={180} className="w-45 h-45 object-contain" />
          </div>

          <h1 className="text-white text-2xl font-bold mb-1.5">Admin Login</h1>
          <p className="text-white/50 text-sm">Access the NollyWin admin dashboard</p>
        </div>

        {/* Form - Better spacing */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-white text-sm font-medium mb-2 block">Email Address</label>
            <Input
              type="email"
              placeholder="admin@nollywin.com"
              {...register("email")}
              className="bg-[#0D0D0D] border-[#2A2A2A] text-white placeholder:text-white/30 h-11 rounded-lg focus:border-primary focus:ring-primary text-sm"
            />
            {errors.email && <p className="text-[#FC0D28] text-xs mt-1.5">{errors.email.message}</p>}
          </div>

          <div>
            <label className="text-white text-sm font-medium mb-2 block">Password</label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                {...register("password")}
                className="bg-[#0D0D0D] border-[#2A2A2A] text-white placeholder:text-white/30 h-11 rounded-lg focus:border-primary focus:ring-primary pr-11 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <p className="text-[#FC0D28] text-xs mt-1.5">{errors.password.message}</p>}
          </div>

          {magicLinkSent && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-sm text-green-400">
              ✓ Magic link sent! Check your email inbox.
            </div>
          )}

          {serverError && (
            <div className="bg-[#FC0D28]/10 border border-[#FC0D28]/30 rounded-lg p-3 text-sm text-[#FC0D28]">
              {serverError}
            </div>
          )}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 bg-primary hover:opacity-90 text-white font-semibold rounded-lg transition-opacity justify-center text-sm"
          >
            {isSubmitting ? "Logging in..." : "Login with Password"}
          </Button>

          {/* Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#2A2A2A]"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-[#1A1A1A] text-white/40">or</span>
            </div>
          </div>

          {/* Magic Link Button */}
          <Button
            type="button"
            onClick={handleMagicLink}
            disabled={magicLinkLoading}
            className="w-full h-11 bg-[#0D0D0D] border-2 border-[#2A2A2A] hover:border-primary text-white font-semibold rounded-lg transition-colors justify-center text-sm"
          >
            {magicLinkLoading ? "Sending..." : "Login with Magic Link"}
          </Button>
        </form>
      </div>
    </div>
  );
}
