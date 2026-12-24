import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

import {
  apiFetch,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "@/lib/api";
import type { AppRole } from "@/lib/pieces";

/** sessionStorage key holding the same-site path to return to after signing in. */
export const RETURN_KEY = "marginalia:return";

export function takeReturnPath(): string | null {
  const value = window.sessionStorage.getItem(RETURN_KEY);
  window.sessionStorage.removeItem(RETURN_KEY);
  return value && value.startsWith("/") && !value.startsWith("//") ? value : null;
}

export type AuthUser = {
  id: string;
  email: string;
  isVerified?: boolean;
  email_verified_at?: string | null;
  providers?: string[];
  created_at?: string;
  updated_at?: string;
};

type AuthResponse = {
  status: string;
  token?: string;
  user: AuthUser;
  roles: AppRole[];
  isWriter: boolean;
  isAdmin?: boolean;
};

type AuthState = {
  user: AuthUser | null;
  loading: boolean;
  roles: AppRole[];
  isWriter: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signUp: (email: string, password: string) => Promise<AuthResponse>;
  signOut: () => void;
  refreshAuth: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  roles: [],
  isWriter: false,
  isAdmin: false,
  signIn: async () => {
    throw new Error("AuthProvider not mounted");
  },
  signUp: async () => {
    throw new Error("AuthProvider not mounted");
  },
  signOut: () => {},
  refreshAuth: async () => {},
});

/** Single JWT auth state manager for the whole app. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback(
    (nextUser: AuthUser | null, nextRoles: AppRole[]) => {
      setUser(nextUser);
      setRoles(nextRoles);
      setLoading(false);
    },
    [],
  );

  const refreshAuth = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      applySession(null, []);
      return;
    }
    try {
      const res = await apiFetch<AuthResponse>("/auth/me");
      applySession(res.user, res.roles ?? []);
    } catch {
      clearStoredToken();
      applySession(null, []);
    }
  }, [applySession]);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResponse> => {
      const res = await apiFetch<AuthResponse>("/auth/login", {
        method: "POST",
        body: { email, password },
        token: null,
      });
      if (res.token) setStoredToken(res.token);
      applySession(res.user, res.roles ?? []);
      router.invalidate();
      await queryClient.invalidateQueries();
      return res;
    },
    [applySession, router, queryClient],
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<AuthResponse> => {
      const res = await apiFetch<AuthResponse>("/auth/register", {
        method: "POST",
        body: { email, password },
        token: null,
      });
      if (res.token) setStoredToken(res.token);
      applySession(res.user, res.roles ?? []);
      router.invalidate();
      await queryClient.invalidateQueries();
      return res;
    },
    [applySession, router, queryClient],
  );

  const signOut = useCallback(() => {
    clearStoredToken();
    applySession(null, []);
    router.invalidate();
    queryClient.clear();
  }, [applySession, router, queryClient]);

  const value: AuthState = {
    user,
    loading,
    roles,
    isWriter: user !== null && roles.includes("writer"),
    isAdmin: user !== null && roles.includes("admin"),
    signIn,
    signUp,
    signOut,
    refreshAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
