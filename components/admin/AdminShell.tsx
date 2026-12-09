"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpLeft, FileText, KeyRound, LayoutDashboard, LoaderCircle, LogOut, PanelRightClose, PanelRightOpen, UserRound, UsersRound } from "lucide-react";
import Wordmark from "@/components/Wordmark";
import { errorMessage } from "@/lib/admin/api";
import { useAdminAuth } from "@/lib/admin/auth-context";
import PasswordDialog from "./PasswordDialog";
import styles from "./AdminShell.module.css";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { admin, logout, routes } = useAdminAuth();
  const navigation = [
    { href: routes.dashboard, label: "داشبورد", icon: LayoutDashboard },
    { href: routes.requests, label: "درخواست‌ها", icon: FileText },
    { href: routes.admins, label: "ادمین‌ها", icon: UsersRound },
  ];
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const logoutRef = useRef(false);

  async function endSession() {
    if (logoutRef.current) return;
    logoutRef.current = true;
    setLoggingOut(true); setLogoutError("");
    try { await logout(); }
    catch (cause) { setLogoutError(errorMessage(cause)); }
    finally { logoutRef.current = false; setLoggingOut(false); }
  }

  return (
    <div className={styles.shell} data-collapsed={collapsed}>
      <aside className={styles.sidebar} aria-label="پنل مدیریت کدوون">
        <div className={styles.sidebarHeader}>
          <Link href={routes.dashboard} className={styles.brand} aria-label="کدوون، پنل مدیریت">
            <Wordmark />
          </Link>
          <button type="button" className={styles.collapseButton} onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "باز کردن منو" : "جمع کردن منو"} title={collapsed ? "باز کردن منو" : "جمع کردن منو"} aria-expanded={!collapsed} aria-controls="admin-navigation">
            {collapsed ? <PanelRightOpen size={18} aria-hidden="true" /> : <PanelRightClose size={18} aria-hidden="true" />}
          </button>
        </div>
        <nav id="admin-navigation" className={styles.navigation} aria-label="بخش‌های مدیریت" data-count={admin?.role === "manager" ? "3" : "2"}>
          {navigation.filter((item) => item.href !== routes.admins || admin?.role === "manager").map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} className={`${styles.navLink} ${active ? styles.active : ""}`} aria-current={active ? "page" : undefined} aria-label={label} title={label}>
                <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className={styles.session}>
          <div className={styles.profile} title={admin?.name}>
            <span className={styles.avatar}><UserRound size={20} strokeWidth={1.7} aria-hidden="true" /></span>
            <div className={styles.identity}><strong>{admin?.name}</strong><span>{admin?.role === "manager" ? "مدیر سامانه" : "ادمین"}</span></div>
          </div>
          <div className={styles.sessionActions}>
            <button type="button" className={styles.sessionButton} onClick={() => setPasswordOpen(true)} disabled={loggingOut} aria-label="رمز عبور" title="رمز عبور"><KeyRound size={17} aria-hidden="true" /><span>رمز عبور</span></button>
            <button type="button" className={styles.sessionButton} onClick={() => void endSession()} disabled={loggingOut} aria-label="خروج" title="خروج">{loggingOut ? <LoaderCircle size={17} className={styles.spin} aria-hidden="true" /> : <LogOut size={17} aria-hidden="true" />}<span>خروج</span></button>
          </div>
          {logoutError ? <p className={styles.logoutError} role="alert">{logoutError}</p> : null}
        </div>
        <Link href="/" className={styles.websiteLink} aria-label="بازگشت به سایت" title="بازگشت به سایت">
          <ArrowUpLeft size={18} aria-hidden="true" />
          <span>بازگشت به سایت</span>
        </Link>
      </aside>
      <main id="main" className={styles.main} tabIndex={-1}>{children}</main>
      {passwordOpen ? <PasswordDialog onClose={() => setPasswordOpen(false)} /> : null}
    </div>
  );
}
