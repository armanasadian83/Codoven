"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { RequestsResponse, ServiceRecord } from "@/lib/admin/types";
import { requestStatuses } from "@/lib/admin/types";
import { useResource } from "./useResource";
import RequestDialog from "./RequestDialog";
import { EmptyState, ErrorState, formatDate, formatNumber, LoadingState, PageHeader, StatusBadge } from "./ui";
import styles from "./Admin.module.css";

export default function Requests() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const params = new URLSearchParams({ page: String(page), pageSize: "10" });
  if (query) params.set("q", query);
  if (status) params.set("status", status);
  if (serviceId) params.set("serviceId", serviceId);
  const requests = useResource<RequestsResponse>(`requests?${params}`);
  const services = useResource<{ items: ServiceRecord[] }>("services");

  useEffect(() => {
    const timer = window.setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setSelectedId(new URLSearchParams(window.location.search).get("request"));
    const syncRequest = () => setSelectedId(new URLSearchParams(window.location.search).get("request"));
    window.addEventListener("popstate", syncRequest);
    return () => window.removeEventListener("popstate", syncRequest);
  }, []);

  function openRequest(id: string) {
    setSelectedId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("request", id);
    window.history.replaceState(window.history.state, "", url);
  }

  function closeRequest() {
    setSelectedId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("request");
    window.history.replaceState(window.history.state, "", url);
  }

  function resetFilters() { setSearch(""); setQuery(""); setStatus(""); setServiceId(""); setPage(1); }
  function refresh() { requests.reload(); services.reload(); }
  const data = requests.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const needsPageCorrection = !requests.loading && !!data && data.page === page && page > totalPages;

  useEffect(() => {
    // Only the response for the current page can move pagination after a refresh.
    if (needsPageCorrection) setPage(totalPages);
  }, [needsPageCorrection, totalPages]);

  return <>
    <PageHeader title="درخواست‌ها" description="پیگیری، سازمان‌دهی و مدیریت درخواست‌های همکاری" onRefresh={refresh} refreshing={requests.loading} />
    {notice ? <p className={styles.successBanner} role="status"><CheckCircle2 size={18} aria-hidden="true" />{notice}</p> : null}
    <section className={styles.surface} aria-label="فهرست درخواست‌ها">
      <div className={styles.filters}>
        <div className={`${styles.field} ${styles.searchField}`}>
          <label className={styles.label} htmlFor="request-search">جستجو در درخواست‌ها</label>
          <Search size={17} aria-hidden="true" />
          <input className={styles.input} id="request-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="نام یا شماره تماس…" type="search" maxLength={100} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="request-status-filter">وضعیت درخواست</label>
          <select className={styles.select} id="request-status-filter" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">همه وضعیت‌ها</option>{requestStatuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="request-service-filter">خدمت مورد نیاز</label>
          <select className={styles.select} id="request-service-filter" value={serviceId} disabled={services.loading || !!services.error} onChange={(event) => { setServiceId(event.target.value); setPage(1); }}>
            <option value="">{services.loading ? "در حال دریافت خدمات…" : "همه خدمات"}</option>{services.data?.items.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </div>
      </div>
      {services.error ? <p className={styles.inlineError} role="alert">فهرست خدمات دریافت نشد. <button className={styles.textButton} type="button" onClick={services.reload}>تلاش دوباره</button></p> : null}
      <div className={styles.countRow}><span>{data ? `${formatNumber(data.total)} درخواست` : "درخواست‌های ثبت‌شده"}</span>{search || status || serviceId ? <button className={styles.textButton} type="button" onClick={resetFilters}>پاک کردن فیلترها</button> : null}</div>
      {requests.loading || needsPageCorrection ? <LoadingState /> : requests.error ? <ErrorState message={requests.error} onRetry={requests.reload} /> : data ? <>
        {data.items.length ? <div className={styles.tableScroll}>
          <table className={styles.table} aria-label="درخواست‌های همکاری">
            <thead><tr><th scope="col">نام و شماره تماس</th><th scope="col">خدمات درخواستی</th><th scope="col">وضعیت</th><th scope="col">مسئول پیگیری</th><th scope="col">تاریخ ثبت</th><th scope="col">جزئیات</th></tr></thead>
            <tbody>{data.items.map((request) => <tr key={request.id}>
              <td><span className={styles.person}><strong>{request.name}</strong><a className={styles.phone} href={`tel:${request.phone}`}>{request.phone}</a></span></td>
              <td><span className={styles.serviceSummary} title={request.services.map((service) => service.title).join("، ")}>{request.services.map((service) => service.title).join("، ") || "—"}</span></td>
              <td><StatusBadge status={request.status} /></td>
              <td className={styles.muted}>{request.assignedAdmin?.name ?? "تعیین نشده"}</td>
              <td className={styles.muted}><time dateTime={request.createdAt}>{formatDate(request.createdAt)}</time></td>
              <td><button className={styles.textButton} onClick={() => openRequest(request.id)} type="button" aria-label={`مشاهده درخواست ${request.name}`}>مشاهده درخواست</button></td>
            </tr>)}</tbody>
          </table>
        </div> : <EmptyState title={query || status || serviceId ? "درخواستی با این مشخصات پیدا نشد." : "هنوز درخواستی ثبت نشده است."} description={query || status || serviceId ? "عبارت جستجو یا فیلترها را تغییر دهید." : "درخواست‌های ثبت‌شده از فرم تماس در این قسمت قابل پیگیری هستند."} />}
        {data.total > 0 ? <div className={styles.pagination}>
          <span>نمایش {formatNumber((data.page - 1) * data.pageSize + 1)} تا {formatNumber(Math.min(data.page * data.pageSize, data.total))} از {formatNumber(data.total)} درخواست</span>
          <div className={styles.paginationControls}>
            <button type="button" className={styles.button} disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronRight size={15} aria-hidden="true" />قبلی</button>
            <span>صفحه {formatNumber(page)} از {formatNumber(totalPages)}</span>
            <button type="button" className={styles.button} disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>بعدی<ChevronLeft size={15} aria-hidden="true" /></button>
          </div>
        </div> : null}
      </> : null}
    </section>
    {selectedId ? <RequestDialog key={selectedId} requestId={selectedId} onClose={closeRequest} onSaved={() => { closeRequest(); requests.reload(); setNotice("تغییرات درخواست با موفقیت ذخیره شد."); }} /> : null}
  </>;
}
