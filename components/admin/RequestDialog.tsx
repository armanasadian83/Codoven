"use client";

import { useRef, useState } from "react";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/admin/api";
import type { AssigneeRecord, AssigneesResponse, RequestDetail, RequestStatus } from "@/lib/admin/types";
import { requestStatuses } from "@/lib/admin/types";
import { useResource } from "./useResource";
import { ErrorState, formatDateTime, formatNumber, LoadingState, Modal, StatusBadge, statusLabel } from "./ui";
import styles from "./Admin.module.css";

export default function RequestDialog({ requestId, onClose, onSaved }: { requestId: string; onClose: () => void; onSaved: () => void }) {
  const request = useResource<RequestDetail>(`requests/${encodeURIComponent(requestId)}`);
  const admins = useResource<AssigneesResponse>("auth/assignees");
  const [busy, setBusy] = useState(false);

  return <Modal title="جزئیات درخواست" subtitle="اطلاعات تماس و روند پیگیری درخواست" onClose={onClose} busy={busy}>
    {request.loading ? <LoadingState /> : request.error ? <ErrorState message={request.error} onRetry={request.reload} /> : request.data ? <RequestEditor request={request.data} admins={admins.data?.items ?? []} adminsLoading={admins.loading} adminsError={admins.error} retryAdmins={admins.reload} onBusyChange={setBusy} onClose={onClose} onSaved={onSaved} /> : null}
  </Modal>;
}

function RequestEditor({ request, admins, adminsLoading, adminsError, retryAdmins, onBusyChange, onClose, onSaved }: {
  request: RequestDetail; admins: AssigneeRecord[]; adminsLoading: boolean; adminsError: string; retryAdmins: () => void; onBusyChange: (value: boolean) => void; onClose: () => void; onSaved: () => void;
}) {
  const [status, setStatus] = useState<RequestStatus>(request.status);
  const [assignedAdminId, setAssignedAdminId] = useState(request.assignedAdminId ?? "");
  const [internalNote, setInternalNote] = useState(request.internalNote);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);
  const availableAdmins = admins.filter((admin) => admin.isActive || admin.id === request.assignedAdminId);
  const missingAssignee = request.assignedAdmin && !availableAdmins.some((admin) => admin.id === request.assignedAdminId);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setError(""); setSaving(true); onBusyChange(true);
    try {
      await apiFetch<RequestDetail>(`requests/${encodeURIComponent(request.id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          internalNote: internalNote.trim(),
          ...((assignedAdminId || null) !== request.assignedAdminId ? { assignedAdminId: assignedAdminId || null } : {}),
        }),
      });
      onSaved();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      savingRef.current = false;
      setSaving(false); onBusyChange(false);
    }
  }

  return <form onSubmit={save}>
    <div className={styles.dialogBody}>
      <dl className={styles.detailMeta}>
        <div><dt>نام و نام خانوادگی</dt><dd>{request.name}</dd></div>
        <div><dt>شماره تماس</dt><dd><a href={`tel:${request.phone}`} dir="ltr">{request.phone}</a></dd></div>
        <div><dt>تاریخ ثبت</dt><dd><time dateTime={request.createdAt}>{formatDateTime(request.createdAt)}</time></dd></div>
        <div><dt>وضعیت فعلی</dt><dd><StatusBadge status={request.status} /></dd></div>
      </dl>
      <div><h3 className={styles.sectionTitle}>سرویس‌های درخواستی</h3><div className={styles.chips}>{request.services.map((service) => <span className={styles.chip} key={service.id}>{service.title}</span>)}</div></div>
      <section className={styles.description}><h3>شرح درخواست</h3><p>{request.description || "توضیحی ثبت نشده است."}</p></section>
      <div className={styles.formGrid}>
        <div className={styles.field}>
          <label htmlFor="detail-status" className={styles.label}>وضعیت پیگیری</label>
          <select id="detail-status" className={styles.select} value={status} onChange={(event) => setStatus(event.target.value as RequestStatus)} disabled={saving}>{requestStatuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
        </div>
        <div className={styles.field}>
          <label htmlFor="detail-assignee" className={styles.label}>مسئول پیگیری</label>
          <select id="detail-assignee" className={styles.select} value={assignedAdminId} onChange={(event) => setAssignedAdminId(event.target.value)} disabled={saving || adminsLoading || !!adminsError}>
            <option value="">{adminsLoading ? "در حال دریافت ادمین‌ها…" : "بدون مسئول"}</option>
            {availableAdmins.map((admin) => <option key={admin.id} value={admin.id}>{admin.name}{!admin.isActive ? " (غیرفعال)" : ""}</option>)}
            {missingAssignee ? <option value={request.assignedAdminId ?? ""}>{request.assignedAdmin?.name}</option> : null}
          </select>
          {adminsError ? <p className={styles.helper} role="alert">دریافت ادمین‌ها انجام نشد. <button type="button" className={styles.textButton} onClick={retryAdmins}>تلاش دوباره</button></p> : null}
        </div>
        <div className={`${styles.field} ${styles.fullWidth}`}>
          <label htmlFor="detail-note" className={styles.label}>یادداشت داخلی <small>فقط برای پیگیری تیم</small></label>
          <textarea id="detail-note" className={styles.textarea} value={internalNote} maxLength={4000} onChange={(event) => setInternalNote(event.target.value)} disabled={saving} placeholder="نتیجه گفتگو یا اقدام بعدی را بنویسید…" rows={4} />
          <span className={styles.characterCount}>{formatNumber(internalNote.length)} / {formatNumber(4000)}</span>
        </div>
      </div>
      <section><h3 className={styles.sectionTitle}>تاریخچه وضعیت</h3>
        {request.history.length ? <ol className={styles.history}>{request.history.map((item) => <li key={item.id}>
          <span>{item.fromStatus ? <>{statusLabel(item.fromStatus)}<ArrowLeft size={12} aria-hidden="true" /></> : "ثبت درخواست:"}<strong>{statusLabel(item.toStatus)}</strong></span>
          <time dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
        </li>)}</ol> : <p className={styles.helper}>تغییری در وضعیت ثبت نشده است.</p>}
      </section>
      <p className={styles.helper}>آخرین به‌روزرسانی: <time dateTime={request.updatedAt}>{formatDateTime(request.updatedAt)}</time></p>
      {error ? <p className={styles.formError} role="alert">{error}</p> : null}
    </div>
    <footer className={styles.dialogFooter}>
      <button className={styles.button} type="button" onClick={onClose} disabled={saving}>انصراف</button>
      <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? <LoaderCircle size={17} className={styles.spin} aria-hidden="true" /> : <Save size={17} aria-hidden="true" />}{saving ? "در حال ذخیره…" : "ذخیره تغییرات"}</button>
    </footer>
  </form>;
}
