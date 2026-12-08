"use client";

import Link from "next/link";
import { ArrowLeft, CheckCheck, CirclePlus, Layers3, RefreshCw, UsersRound } from "lucide-react";
import type { DashboardResponse } from "@/lib/admin/types";
import { useResource } from "./useResource";
import { EmptyState, ErrorState, formatDate, formatNumber, LoadingState, PageHeader, StatusBadge } from "./ui";
import styles from "./Admin.module.css";
import { useAdminAuth } from "@/lib/admin/auth-context";

export default function Dashboard() {
  const { admin } = useAdminAuth();
  const { data, loading, error, reload } = useResource<DashboardResponse>("dashboard");
  const metrics = data ? [
    { label: "کل درخواست‌ها", value: data.totalRequests, icon: Layers3 },
    { label: "درخواست‌های جدید", value: data.newRequests, icon: CirclePlus },
    { label: "در حال پیگیری", value: data.inProgressRequests, icon: RefreshCw },
    { label: "تکمیل‌شده", value: data.completedRequests, icon: CheckCheck },
  ] : [];
  const largestCount = data ? Math.max(...data.serviceBreakdown.map((service) => service.count), 1) : 1;

  return <>
    <PageHeader title="داشبورد" description="نمای کلی درخواست‌ها و فعالیت‌های کدوون" onRefresh={reload} refreshing={loading} />
    {loading ? <section className={styles.surface}><LoadingState /></section> : error ? <section className={styles.surface}><ErrorState message={error} onRetry={reload} /></section> : data ? <>
      <section className={styles.metrics} aria-label="آمار درخواست‌ها">
        {metrics.map(({ label, value, icon: Icon }) => <article key={label} className={`${styles.surface} ${styles.metric}`}>
          <span className={styles.metricIcon}><Icon size={22} strokeWidth={1.7} aria-hidden="true" /></span>
          <h2 className={styles.metricLabel}>{label}</h2><p className={styles.metricValue}>{formatNumber(value)}</p>
        </article>)}
      </section>
      <div className={styles.dashboardGrid}>
        <section className={`${styles.surface} ${styles.recentPanel}`}>
          <div className={styles.panelHeader}><h2>آخرین درخواست‌ها</h2><Link href="/admin/requests" className={styles.textButton}>مشاهده همه <ArrowLeft size={15} aria-hidden="true" /></Link></div>
          <div className={styles.tableScroll}>
            <table className={styles.table} aria-label="پنج درخواست اخیر">
              <thead><tr><th scope="col">نام و شماره تماس</th><th scope="col">خدمت</th><th scope="col">وضعیت</th><th scope="col">تاریخ</th><th scope="col"><span className="sr-only">جزئیات</span></th></tr></thead>
              <tbody>{data.recentRequests.map((request) => <tr key={request.id}>
                <td><span className={styles.person}><strong>{request.name}</strong><span className={styles.phone}>{request.phone}</span></span></td>
                <td><span className={styles.serviceSummary} title={request.services.map((service) => service.title).join("، ")}>{request.services.map((service) => service.title).join("، ") || "—"}</span></td>
                <td><StatusBadge status={request.status} /></td><td className={styles.muted}><time dateTime={request.createdAt}>{formatDate(request.createdAt)}</time></td>
                <td><Link href={`/admin/requests?request=${encodeURIComponent(request.id)}`} className={styles.textButton} aria-label={`جزئیات درخواست ${request.name}`}>مشاهده</Link></td>
              </tr>)}</tbody>
            </table>
          </div>
          {!data.recentRequests.length ? <EmptyState title="هنوز درخواستی ثبت نشده است." description="درخواست‌های فرم تماس پس از ثبت در این بخش نمایش داده می‌شوند." /> : null}
        </section>
        <section className={`${styles.surface} ${styles.breakdownPanel}`}>
          <div className={styles.panelHeader}><h2>درخواست‌ها بر اساس خدمت</h2></div>
          {data.serviceBreakdown.length ? <div className={styles.breakdownList}>{data.serviceBreakdown.map((service) => <div className={styles.breakdownItem} key={service.serviceId}>
            <span className={styles.breakdownTitle}>{service.title}</span><span className={styles.breakdownCount}>{formatNumber(service.count)}</span>
            <div className={styles.barTrack} aria-hidden="true"><div className={styles.barFill} style={{ width: `${service.count / largestCount * 100}%` }} /></div>
          </div>)}</div> : <EmptyState title="خدمتی برای نمایش وجود ندارد." description="آمار درخواست‌ها برای خدمات ثبت‌شده نمایش داده می‌شود." />}
        </section>
      </div>
      {admin?.role === "manager" ? <section className={`${styles.surface} ${styles.adminBand}`}>
        <span className={styles.adminBandIcon}><UsersRound size={27} strokeWidth={1.6} aria-hidden="true" /></span>
        <div><h2>ادمین‌ها</h2><p>{formatNumber(data.activeAdmins)} ادمین فعال از {formatNumber(data.totalAdmins)} ادمین ثبت‌شده</p></div>
        <Link href="/admin/admins" className={styles.button}>مدیریت ادمین‌ها <ArrowLeft size={16} aria-hidden="true" /></Link>
      </section> : null}
    </> : null}
  </>;
}
