"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpLeft, FileText, LayoutDashboard, UsersRound } from "lucide-react";
import Wordmark from "@/components/Wordmark";
import styles from "./AdminShell.module.css";

const navigation = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
  { href: "/admin/requests", label: "درخواست‌ها", icon: FileText },
  { href: "/admin/admins", label: "ادمین‌ها", icon: UsersRound },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="پنل مدیریت کدوون">
        <Link href="/admin" className={styles.brand} aria-label="کدوون، پنل مدیریت">
          <Wordmark />
          <span className={styles.brandCaption}>پنل مدیریت</span>
        </Link>
        <nav className={styles.navigation} aria-label="بخش‌های مدیریت">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} className={`${styles.navLink} ${active ? styles.active : ""}`} aria-current={active ? "page" : undefined}>
                <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <Link href="/" className={styles.websiteLink}>
          <ArrowUpLeft size={20} aria-hidden="true" />
          <span>بازگشت به سایت</span>
        </Link>
      </aside>
      <main id="main" className={styles.main} tabIndex={-1}>{children}</main>
    </div>
  );
}
