import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type Context, type ReactNode } from "react";

import { authService } from "@/services/authService";
import type { LoginRequest, RegisterRequest, User } from "@/types";

interface AuthContextValue {
  user: User | null;
  /** False until the stored session has been checked in the browser. */
  isReady: boolean;
  login: (req: LoginRequest) => Promise<User>;
  register: (req: RegisterRequest) => Promise<User>;
  logout: () => void;
  setUser: (user: User) => void;
}

// Preserve the context instance across hot module reloads.
const globalForAuth = globalThis as unknown as {
  __cinematchAuthContext?: Context<AuthContextValue | null>;
};
const AuthContext =
  globalForAuth.__cinematchAuthContext ??
  (globalForAuth.__cinematchAuthContext = createContext<AuthContextValue | null>(null));

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;
    authService
      .getCurrentUser()
      .then((u) => active && setUserState(u))
      .finally(() => active && setIsReady(true));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (req: LoginRequest) => {
    const u = await authService.login(req);
    setUserState(u);
    return u;
  }, []);

  const register = useCallback(async (req: RegisterRequest) => {
    const u = await authService.register(req);
    setUserState(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUserState(null);
    queryClient.removeQueries({ queryKey: ["user"] });
    queryClient.removeQueries({ queryKey: ["recommendations"] });
  }, [queryClient]);

  const value = useMemo(
    () => ({ user, isReady, login, register, logout, setUser: setUserState }),
    [user, isReady, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const noProvider = () => Promise.reject(new Error("Sign-in isn't available right now. Please refresh the page."));

/** Used only if a consumer renders outside <AuthProvider> (e.g. a stale dev hot reload): behaves as "still loading" instead of blanking the page. */
const FALLBACK_AUTH: AuthContextValue = {
  user: null,
  isReady: false,
  login: noProvider,
  register: noProvider,
  logout: () => {},
  setUser: () => {},
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    if (import.meta.env.DEV) console.error("useAuth was called outside <AuthProvider>; using a signed-out fallback.");
    return FALLBACK_AUTH;
  }
  return ctx;
}
