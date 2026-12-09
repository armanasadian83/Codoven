"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import Wordmark from "@/components/Wordmark";
import { ApiError, apiFetch, errorMessage, onSessionExpired, setCsrfToken } from "@/lib/admin/api";
import type { AdminRecord, AdminSession } from "@/lib/admin/types";
import { adminRoutes, safeAdminDestination } from "@/lib/admin/navigation";
import { AdminAuthContext, useAdminAuth, type AuthStatus } from "@/lib/admin/auth-context";
import AdminShell from "./AdminShell";
import styles from "./AdminAuth.module.css";

export default function AdminAuth({ children, basePath }: { children: React.ReactNode; basePath: string }) {
  const routes = useMemo(() => adminRoutes(basePath), [basePath]);
  const [admin, setAdmin] = useState<AdminRecord | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);
  const authenticated = useRef(false);
  const sessionVersion = useRef(0);
  const mounted = useRef(false);

  const clearSession = useCallback(() => {
    sessionVersion.current++;
    authenticated.current = false;
    setCsrfToken(null);
    setAdmin(null);
    setError("");
    setSessionExpired(false);
    setStatus("anonymous");
  }, []);

  const expireSession = useCallback(() => {
    clearSession();
    setSessionExpired(true);
  }, [clearSession]);

  const acceptSession = useCallback((session: AdminSession) => {
    sessionVersion.current++;
    authenticated.current = true;
    setCsrfToken(session.csrfToken);
    setAdmin(session.admin);
    setError("");
    setSessionExpired(false);
    setStatus("authenticated");
  }, []);

  const checkSession = useCallback(async (signal?: AbortSignal) => {
    const version = ++sessionVersion.current;
    try {
      const session = await apiFetch<AdminSession>("auth/me", { signal });
      if (mounted.current && !signal?.aborted && version === sessionVersion.current) acceptSession(session);
    } catch (cause) {
      if (!mounted.current || signal?.aborted || version !== sessionVersion.current) return;
      if (cause instanceof ApiError && cause.status === 401) {
        if (authenticated.current) expireSession();
        else clearSession();
      }
      else { setError(errorMessage(cause)); setStatus("error"); }
    }
  }, [acceptSession, clearSession, expireSession]);

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    void checkSession(controller.signal);
    const removeExpiredListener = onSessionExpired(expireSession);
    const refreshOnFocus = () => { if (!document.hidden) void checkSession(controller.signal); };
    const refreshOnRestore = (event: PageTransitionEvent) => { if (event.persisted) refreshOnFocus(); };
    window.addEventListener("focus", refreshOnFocus);
    window.addEventListener("pageshow", refreshOnRestore);
    return () => {
      mounted.current = false;
      sessionVersion.current++;
      controller.abort();
      removeExpiredListener();
      window.removeEventListener("focus", refreshOnFocus);
      window.removeEventListener("pageshow", refreshOnRestore);
      setCsrfToken(null);
    };
  }, [checkSession, expireSession]);

  const login = useCallback(async (email: string, password: string) => {
    sessionVersion.current++;
    const session = await apiFetch<AdminSession>("auth/login", { method: "POST", body: JSON.stringify({ email: email.trim(), password }) });
    if (mounted.current) acceptSession(session);
  }, [acceptSession]);

  const logout = useCallback(async () => {
    sessionVersion.current++;
    try {
      await apiFetch<{ ok: boolean }>("auth/logout", { method: "POST" });
    } catch (cause) {
      if (!(cause instanceof ApiError && cause.status === 401)) throw cause;
    }
    clearSession();
  }, [clearSession]);

  const refresh = useCallback(async () => { setStatus("loading"); await checkSession(); }, [checkSession]);
  const value = useMemo(() => ({ routes, admin, status, error, sessionExpired, login, logout, refresh, clearSession }), [routes, admin, status, error, sessionExpired, login, logout, refresh, clearSession]);
  return <AdminAuthContext.Provider value={value}><AdminAccess>{children}</AdminAccess></AdminAuthContext.Provider>;
}

function AdminAccess({ children }: { children: React.ReactNode }) {
  const { admin, status, error, refresh, routes } = useAdminAuth();
  const pathname = usePathname();
  const router = useRouter();
  const loginPage = pathname === routes.login;

  useEffect(() => {
    if (status === "anonymous" && !loginPage) {
      const next = safeAdminDestination(`${window.location.pathname}${window.location.search}`, routes.dashboard);
      router.replace(`${routes.login}?next=${encodeURIComponent(next)}`);
    }
  }, [status, loginPage, router, routes]);

  if (status === "loading" || (status === "anonymous" && !loginPage)) return <AuthLoading />;
  if (status === "error") return <main id="main" className={styles.statePage} tabIndex={-1}>
    <Wordmark /><LockKeyhole size={32} aria-hidden="true" /><h1>بررسی دسترسی انجام نشد</h1><p>{error}</p>
    <button className={styles.primary} type="button" onClick={() => void refresh()}>تلاش دوباره</button>
    <Link className={styles.homeLink} href="/">بازگشت به سایت<ArrowRight size={16} aria-hidden="true" /></Link>
  </main>;
  if (loginPage) return children;
  if (!admin) return <AuthLoading />;
  if ((pathname === routes.admins || pathname.startsWith(`${routes.admins}/`)) && admin.role !== "manager") return <AdminShell>
    <section className={styles.forbidden} aria-labelledby="access-denied-title"><ShieldCheck size={36} aria-hidden="true" /><h1 id="access-denied-title">دسترسی به این بخش محدود است</h1><p>مدیریت ادمین‌ها فقط برای مدیران فعال در دسترس است.</p><Link className={styles.primary} href={routes.dashboard}>بازگشت به داشبورد</Link></section>
  </AdminShell>;
  return <AdminShell>{children}</AdminShell>;
}

export function AuthLoading() {
  return <main id="main" className={styles.statePage} tabIndex={-1}><Wordmark /><p className={styles.checking} role="status"><LoaderCircle size={21} className={styles.spinner} aria-hidden="true" />در حال بررسی دسترسی…</p></main>;
}
