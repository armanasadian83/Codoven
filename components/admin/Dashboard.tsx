"use client";

import Link from "next/link";
import { Archive, ArrowLeft, CheckCheck, CirclePlus, RefreshCw, UsersRound } from "lucide-react";
import type { DashboardResponse } from "@/lib/admin/types";
import { useAdminAuth } from "@/lib/admin/auth-context";
import { useResource } from "./useResource";
import { EmptyState, ErrorState, formatDate, formatNumber, LoadingState, PageHeader, StatusBadge } from "./ui";
import styles from "./Admin.module.css";
import dashboard from "./Dashboard.module.css";

export default function Dashboard() {
  const { admin, routes } = useAdminAuth();
  const { data, loading, error, reload } = useResource<DashboardResponse>("dashboard");
  const metrics = data ? [
    { label: "درخواست‌های جدید", value: data.newRequests, icon: CirclePlus },
    { label: "در حال پیگیری", value: data.inProgressRequests, icon: RefreshCw },
    { label: "تکمیل‌شده", value: data.completedRequests, icon: CheckCheck },
    { label: "بایگانی‌شده", value: data.archivedRequests, icon: Archive },
  ] : [];
  const largestCount = data ? Math.max(...data.serviceBreakdown.map((service) => service.count), 1) : 1;

  return <>
    <PageHeader title="داشبورد" description="نمای کلی درخواست‌ها و فعالیت‌های کدوون" onRefresh={reload} refreshing={loading} />
    {loading ? <section className={styles.surface}><LoadingState /></section> : error ? <section className={styles.surface}><ErrorState message={error} onRetry={reload} /></section> : data ? <div className={dashboard.layout}>
      <section className={dashboard.overview} aria-labelledby="request-overview-title">
        <h2 id="request-overview-title">نمای کلی درخواست‌ها</h2>
        <p className={dashboard.total}>{formatNumber(data.totalRequests)}</p>
        <p className={dashboard.totalLabel}>کل درخواست‌ها</p>
        <Link href={routes.requests} className={`${styles.primaryButton} ${dashboard.summaryAction}`}>مشاهده درخواست‌ها <ArrowLeft size={18} aria-hidden="true" /></Link>
        <div className={dashboard.metrics} aria-label="آمار وضعیت درخواست‌ها">
          {metrics.map(({ label, value, icon: Icon }) => <article key={label} className={dashboard.metricCard}>
            <h3><Icon size={16} strokeWidth={1.7} aria-hidden="true" />{label}</h3>
            <p>{formatNumber(value)}</p>
          </article>)}
        </div>
      </section>

      <section className={`${styles.surface} ${dashboard.recentPanel}`}>
        <div className={styles.panelHeader}><h2>آخرین درخواست‌ها</h2><Link href={routes.requests} className={styles.textButton}>مشاهده همه <ArrowLeft size={15} aria-hidden="true" /></Link></div>
        <div className={styles.tableScroll}>
          <table className={styles.table} aria-label="پنج درخواست اخیر">
            <thead><tr><th scope="col">نام و شماره تماس</th><th scope="col">سرویس</th><th scope="col">وضعیت</th><th scope="col">تاریخ</th><th scope="col"><span className="sr-only">جزئیات</span></th></tr></thead>
            <tbody>{data.recentRequests.map((request) => <tr key={request.id}>
              <td><span className={styles.person}><strong>{request.name}</strong><span className={styles.phone}>{request.phone}</span></span></td>
              <td><span className={styles.serviceSummary} title={request.services.map((service) => service.title).join("، ")}>{request.services.map((service) => service.title).join("، ") || "—"}</span></td>
              <td><StatusBadge status={request.status} /></td><td className={styles.muted}><time dateTime={request.createdAt}>{formatDate(request.createdAt)}</time></td>
              <td><Link href={`${routes.requests}?request=${encodeURIComponent(request.id)}`} className={`${styles.textButton} ${dashboard.viewRequest}`} aria-label={`جزئیات درخواست ${request.name}`}>مشاهده <ArrowLeft size={14} aria-hidden="true" /></Link></td>
            </tr>)}</tbody>
          </table>
        </div>
        {!data.recentRequests.length ? <EmptyState title="هنوز درخواستی ثبت نشده است." description="درخواست‌های فرم تماس پس از ثبت در این بخش نمایش داده می‌شوند." /> : null}
      </section>

      <section className={dashboard.breakdownPanel} aria-labelledby="service-breakdown-title">
        <h2 id="service-breakdown-title">درخواست‌ها بر اساس سرویس</h2>
        {data.serviceBreakdown.length ? <div className={dashboard.breakdownList}>{data.serviceBreakdown.map((service) => <div className={dashboard.breakdownItem} key={service.serviceId}>
          <span className={dashboard.breakdownTitle}>{service.title}</span><span className={dashboard.breakdownCount}>{formatNumber(service.count)}</span>
          <div className={dashboard.barTrack} aria-hidden="true"><div className={dashboard.barFill} style={{ width: `${service.count / largestCount * 100}%` }} /></div>
        </div>)}</div> : <EmptyState title="سرویسی برای نمایش وجود ندارد." description="آمار درخواست‌ها برای سرویس‌های ثبت‌شده نمایش داده می‌شود." />}
      </section>

      {admin?.role === "manager" ? <section className={dashboard.teamPanel} aria-labelledby="team-summary-title">
        <div className={dashboard.teamHeader}><h2 id="team-summary-title">تیم کدوون</h2><span><UsersRound size={25} strokeWidth={1.6} aria-hidden="true" /></span></div>
        <p className={dashboard.teamCount}>{formatNumber(data.activeAdmins)}</p>
        <p className={dashboard.teamLabel}>ادمین فعال از {formatNumber(data.totalAdmins)} ادمین</p>
        <Link href={routes.admins} className={`${styles.primaryButton} ${dashboard.summaryAction}`}>مدیریت ادمین‌ها <ArrowLeft size={18} aria-hidden="true" /></Link>
      </section> : null}
    </div> : null}
  </>;
}
