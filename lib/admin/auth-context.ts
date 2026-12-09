"use client";

import { createContext, useContext } from "react";
import type { AdminRecord } from "./types";
import type { AdminRoutes } from "./navigation";

export type AuthStatus = "loading" | "authenticated" | "anonymous" | "error";
export type AuthValue = {
  routes: AdminRoutes;
  admin: AdminRecord | null;
  status: AuthStatus;
  error: string;
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  clearSession: () => void;
};

export const AdminAuthContext = createContext<AuthValue | null>(null);

export function useAdminAuth() {
  const value = useContext(AdminAuthContext);
  if (!value) throw new Error("Admin authentication provider is missing.");
  return value;
}
