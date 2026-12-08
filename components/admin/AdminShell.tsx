"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpLeft, FileText, KeyRound, LayoutDashboard, LoaderCircle, LogOut, UsersRound } from "lucide-react";
import Wordmark from "@/components/Wordmark";
import { errorMessage } from "@/lib/admin/api";
import { useAdminAuth } from "@/lib/admin/auth-context";
import PasswordDialog from "./PasswordDialog";
import styles from "./AdminShell.module.css";

const navigation = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
  { href: "/admin/requests", label: "درخواست‌ها", icon: FileText },
  { href: "/admin/admins", label: "ادمین‌ها", icon: UsersRound },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { admin, logout } = useAdminAuth();
  const [passwordOpen, setPasswordOpen] = useState(false);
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
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="پنل مدیریت کدوون">
        <Link href="/admin" className={styles.brand} aria-label="کدوون، پنل مدیریت">
          <Wordmark />
          <span className={styles.brandCaption}>پنل مدیریت</span>
        </Link>
        <nav className={styles.navigation} aria-label="بخش‌های مدیریت" data-count={admin?.role === "manager" ? "3" : "2"}>
          {navigation.filter((item) => item.href !== "/admin/admins" || admin?.role === "manager").map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} className={`${styles.navLink} ${active ? styles.active : ""}`} aria-current={active ? "page" : undefined}>
                <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className={styles.session}>
          <div className={styles.identity}><strong>{admin?.name}</strong><span>{admin?.role === "manager" ? "مدیر سامانه" : "ادمین"}</span></div>
          <div className={styles.sessionActions}>
            <button type="button" className={styles.sessionButton} onClick={() => setPasswordOpen(true)} disabled={loggingOut}><KeyRound size={16} aria-hidden="true" />رمز عبور</button>
            <button type="button" className={styles.sessionButton} onClick={() => void endSession()} disabled={loggingOut}>{loggingOut ? <LoaderCircle size={16} className={styles.spin} aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}خروج</button>
          </div>
          {logoutError ? <p className={styles.logoutError} role="alert">{logoutError}</p> : null}
        </div>
        <Link href="/" className={styles.websiteLink}>
          <ArrowUpLeft size={20} aria-hidden="true" />
          <span>بازگشت به سایت</span>
        </Link>
      </aside>
      <main id="main" className={styles.main} tabIndex={-1}>{children}</main>
      {passwordOpen ? <PasswordDialog onClose={() => setPasswordOpen(false)} /> : null}
    </div>
  );
}
