"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, LoaderCircle, Pencil, Plus, Search } from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/admin/api";
import type { AdminRecord, AdminsResponse } from "@/lib/admin/types";
import { adminRoles } from "@/lib/admin/types";
import { useResource } from "./useResource";
import AdminDialog from "./AdminDialog";
import { EmptyState, ErrorState, formatNumber, LoadingState, PageHeader } from "./ui";
import styles from "./Admin.module.css";
import records from "./Records.module.css";
import { useAdminAuth } from "@/lib/admin/auth-context";

export default function Admins() {
  const { admin: signedInAdmin } = useAdminAuth();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminRecord | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [mutationError, setMutationError] = useState("");
  const togglingRef = useRef(false);
  const params = new URLSearchParams({ q: query });
  if (activeFilter) params.set("isActive", activeFilter);
  const admins = useResource<AdminsResponse>(`admins?${params}`);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  function openEditor(record: AdminRecord | null) { setEditing(record); setDialogOpen(true); }

  async function toggleActive(record: AdminRecord) {
    if (togglingRef.current) return;
    togglingRef.current = true;
    setPendingId(record.id); setMutationError(""); setNotice("");
    try {
      await apiFetch<AdminRecord>(`admins/${encodeURIComponent(record.id)}`, { method: "PATCH", body: JSON.stringify({ isActive: !record.isActive }) });
      setNotice(record.isActive ? `وضعیت «${record.name}» به غیرفعال تغییر کرد.` : `وضعیت «${record.name}» به فعال تغییر کرد.`);
      admins.reload();
    } catch (cause) {
      setMutationError(errorMessage(cause));
    } finally {
      togglingRef.current = false;
      setPendingId(null);
    }
  }

  return <>
    <PageHeader title="ادمین‌ها" description="مدیریت اعضای تیم و مسئولان پیگیری درخواست‌ها" onRefresh={admins.reload} refreshing={admins.loading} action={<button className={styles.primaryButton} type="button" onClick={() => openEditor(null)}><Plus size={18} aria-hidden="true" />افزودن ادمین</button>} />
    {notice ? <p className={styles.successBanner} role="status"><CheckCircle2 size={18} aria-hidden="true" />{notice}</p> : null}
    {mutationError ? <p className={styles.formError} role="alert">{mutationError}</p> : null}
    <section className={records.filtersBox} aria-labelledby="admin-filters-heading">
      <header className={records.filtersHeading}><h2 id="admin-filters-heading">فیلتر ادمین‌ها</h2></header>
      <div className={`${styles.filters} ${styles.adminFilters} ${records.filterGrid} ${records.adminFilterGrid}`}>
        <div className={`${styles.field} ${styles.searchField}`}>
          <label className={styles.label} htmlFor="admin-search">جستجو در ادمین‌ها</label><Search size={17} aria-hidden="true" />
          <input className={styles.input} id="admin-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="نام، ایمیل یا شماره تماس…" type="search" maxLength={100} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="admin-active-filter">وضعیت فعالیت</label>
          <select className={styles.select} id="admin-active-filter" value={activeFilter} onChange={(event) => setActiveFilter(event.target.value)}><option value="">همه ادمین‌ها</option><option value="true">فعال</option><option value="false">غیرفعال</option></select>
        </div>
      </div>
    </section>
    <section className={`${styles.surface} ${records.resultsBox}`} aria-label="فهرست ادمین‌ها">
      <div className={`${styles.countRow} ${records.resultsHeading}`}><div className={records.titleRow}><h2>فهرست ادمین‌ها</h2><span className={records.countPill}>{admins.data ? `${formatNumber(admins.data.total)} ادمین` : "اعضای ثبت‌شده"}</span></div>{search || activeFilter ? <button className={styles.textButton} type="button" onClick={() => { setSearch(""); setQuery(""); setActiveFilter(""); }}>پاک کردن فیلترها</button> : null}</div>
      {admins.loading ? <LoadingState /> : admins.error ? <ErrorState message={admins.error} onRetry={admins.reload} /> : admins.data ? <>
        {admins.data.items.length ? <div className={styles.tableScroll}>
          <table className={styles.table} aria-label="اعضای تیم کدوون">
            <thead><tr><th scope="col">نام ادمین</th><th scope="col">ایمیل</th><th scope="col">شماره تماس</th><th scope="col">نقش</th><th scope="col">وضعیت</th><th scope="col">عملیات</th></tr></thead>
            <tbody>{admins.data.items.map((admin) => <tr key={admin.id}>
              <td><span className={styles.person}><strong>{admin.name}</strong></span></td>
              <td><span className={styles.tableEmail} title={admin.email}>{admin.email}</span></td>
              <td><span className={styles.phone}>{admin.phone || "—"}</span></td>
              <td><span className={styles.role}>{adminRoles.find((role) => role.value === admin.role)?.label ?? admin.role}</span></td>
              <td><span className={`${styles.status} ${admin.isActive ? styles.active : styles.inactive}`}>{admin.isActive ? "فعال" : "غیرفعال"}</span></td>
              <td><div className={styles.actionRow}>
                <button className={styles.textButton} type="button" onClick={() => openEditor(admin)} disabled={pendingId !== null} aria-label={`ویرایش ${admin.name}`}><Pencil size={14} aria-hidden="true" />ویرایش</button>
                <button className={styles.textButton} type="button" onClick={() => toggleActive(admin)} disabled={pendingId !== null || admin.id === signedInAdmin?.id} title={admin.id === signedInAdmin?.id ? "حساب فعال خود را نمی‌توانید غیرفعال کنید." : undefined} aria-label={`${admin.isActive ? "غیرفعال" : "فعال"} کردن ${admin.name}`}>{pendingId === admin.id ? <LoaderCircle size={14} className={styles.spin} aria-hidden="true" /> : null}{admin.isActive ? "غیرفعال کردن" : "فعال کردن"}</button>
              </div></td>
            </tr>)}</tbody>
          </table>
        </div> : <EmptyState title={query || activeFilter ? "ادمینی با این مشخصات پیدا نشد." : "هنوز ادمینی ثبت نشده است."} description={query || activeFilter ? "عبارت جستجو یا فیلتر وضعیت را تغییر دهید." : "اعضای تیم را اضافه کنید تا بتوانید پیگیری درخواست‌ها را به آن‌ها بسپارید."} action={!query && !activeFilter ? <button className={styles.button} onClick={() => openEditor(null)} type="button"><Plus size={16} aria-hidden="true" />افزودن اولین ادمین</button> : undefined} />}
      </> : null}
    </section>
    {dialogOpen ? <AdminDialog admin={editing} onClose={() => setDialogOpen(false)} onSaved={() => { setDialogOpen(false); admins.reload(); setMutationError(""); setNotice(editing ? "اطلاعات ادمین با موفقیت به‌روزرسانی شد." : "ادمین جدید با موفقیت اضافه شد."); }} /> : null}
  </>;
}
