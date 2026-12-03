"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import {
  clearDemoAuthenticated,
  isDemoAuthenticated,
  setDemoAuthenticated,
  validateDemoCredentials,
} from "@/lib/auth-demo";
import { useBrowserSnapshot, useHydrated } from "@/lib/use-browser-store";

const AUTH_UPDATED_EVENT = "go-details-auth-updated";

type AuthContextValue = {
  ready: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const isAuthenticated = useBrowserSnapshot(isDemoAuthenticated, false, [AUTH_UPDATED_EVENT]);
  const ready = useHydrated();

  const login = useCallback((username: string, password: string) => {
    if (!validateDemoCredentials(username, password)) return false;
    setDemoAuthenticated();
    window.dispatchEvent(new Event(AUTH_UPDATED_EVENT));
    return true;
  }, []);

  const logout = useCallback(() => {
    clearDemoAuthenticated();
    window.dispatchEvent(new Event(AUTH_UPDATED_EVENT));
  }, []);

  const value = useMemo(
    () => ({ ready, isAuthenticated, login, logout }),
    [ready, isAuthenticated, login, logout],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
