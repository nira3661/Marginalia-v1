import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { apiFetch, clearStoredToken, getStoredToken } from "@/lib/api";

// JWT token lives in localStorage, so the gate runs client-side only.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const token = getStoredToken();
    if (!token) throw redirect({ to: "/auth" });
    try {
      await apiFetch("/auth/me");
    } catch {
      clearStoredToken();
      throw redirect({ to: "/auth" });
    }
  },
  component: () => <Outlet />,
});
