"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, Inbox, LoaderCircle, RefreshCw, X } from "lucide-react";
import type { RequestStatus } from "@/lib/admin/types";
import { requestStatuses } from "@/lib/admin/types";
import styles from "./Admin.module.css";

const numberFormatter = new Intl.NumberFormat("fa-IR");
const dateFormatter = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", year: "numeric", month: "short", day: "numeric" });
const timeFormatter = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" });

export const formatNumber = (value: number) => numberFormatter.format(value);
export const formatDate = (value: string) => dateFormatter.format(new Date(value));
export const formatDateTime = (value: string) => `${formatDate(value)}، ${timeFormatter.format(new Date(value))}`;
export const statusLabel = (value: RequestStatus) => requestStatuses.find((status) => status.value === value)?.label ?? value;

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={`${styles.status} ${styles[status]}`}>{statusLabel(status)}</span>;
}

export function PageHeader({ title, description, onRefresh, refreshing, action }: { title: string; description: string; onRefresh: () => void; refreshing: boolean; action?: React.ReactNode }) {
  return <>
    <div className={styles.toolbar}>
      <p className={styles.breadcrumb}><span>پنل مدیریت</span><span aria-hidden="true">/</span><strong>{title}</strong></p>
      <button className={styles.button} onClick={onRefresh} disabled={refreshing} type="button"><RefreshCw size={17} className={refreshing ? styles.spin : undefined} aria-hidden="true" /><span>به‌روزرسانی</span></button>
    </div>
    <header className={styles.pageHeader}>
      <div><h1>{title}</h1><p>{description}</p></div>
      {action}
    </header>
  </>;
}

export function LoadingState({ label = "در حال دریافت اطلاعات…" }: { label?: string }) {
  return <div className={styles.loading} role="status"><LoaderCircle size={25} className={styles.spin} aria-hidden="true" /><span>{label}</span></div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className={styles.errorState} role="alert"><AlertCircle size={26} aria-hidden="true" /><h2>دریافت اطلاعات انجام نشد</h2><p>{message}</p><button className={styles.button} onClick={onRetry} type="button">تلاش دوباره</button></div>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className={styles.emptyState}><span className={styles.emptyIcon}><Inbox size={36} strokeWidth={1.3} aria-hidden="true" /></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function Modal({ title, subtitle, onClose, busy = false, children }: { title: string; subtitle?: string; onClose: () => void; busy?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      if (focused?.isConnected) focused.focus();
    };
  }, []);

  return <dialog ref={ref} className={styles.dialog} aria-labelledby="admin-dialog-title" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
    <header className={styles.dialogHeader}>
      <div><h2 id="admin-dialog-title">{title}</h2>{subtitle ? <p>{subtitle}</p> : null}</div>
      <button className={styles.iconButton} type="button" aria-label="بستن پنجره" onClick={onClose} disabled={busy}><X size={21} aria-hidden="true" /></button>
    </header>
    {children}
  </dialog>;
}
