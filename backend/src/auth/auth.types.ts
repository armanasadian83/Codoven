import type { Admin } from "../admins/admins.types";

export type AuthAdmin = Admin;
export type CredentialRow = {
  id: string; name: string; email: string; phone: string;
  role: "manager" | "admin"; is_active: boolean; password_hash: string | null;
  created_at: Date | string; updated_at: Date | string;
};
export type AuthSession = { admin: AuthAdmin; csrfToken: string };
export type AuthPrincipal = { admin: AuthAdmin; token: string };
export type AuthRequest = {
  method: string;
  path: string;
  ip?: string;
  socket?: { remoteAddress?: string };
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  auth?: AuthPrincipal;
};
