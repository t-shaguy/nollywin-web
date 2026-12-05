import { useAdminAuthStore } from "@/store/admin-auth-store";

/**
 * Hook to check if the current admin user is a checker (AUTH role)
 * Checkers can view everything but cannot make changes
 */
export function useIsChecker() {
  const session = useAdminAuthStore((s) => s.session);
  return session?.role === "AUTH";
}

/**
 * Hook to check if the current admin user is a maker (ADMIN role)
 * Makers can create and edit
 */
export function useIsMaker() {
  const session = useAdminAuthStore((s) => s.session);
  return session?.role === "ADMIN";
}
