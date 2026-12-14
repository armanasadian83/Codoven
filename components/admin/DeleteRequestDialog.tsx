"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Trash2, TriangleAlert } from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/admin/api";
import type { RequestSummary } from "@/lib/admin/types";
import { Modal } from "./ui";
import styles from "./Admin.module.css";

export default function DeleteRequestDialog({ request, onClose, onDeleted }: {
  request: Pick<RequestSummary, "id" | "name" | "phone">;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const cancelButton = useRef<HTMLButtonElement>(null);

  useEffect(() => { cancelButton.current?.focus(); }, []);

  function close() {
    if (!pending.current) onClose();
  }

  async function remove() {
    if (pending.current) return;
    pending.current = true;
    setDeleting(true);
    setError("");
    try {
      await apiFetch<void>(`requests/${request.id}`, { method: "DELETE" });
      onDeleted(request.id);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      pending.current = false;
      setDeleting(false);
    }
  }

  return <Modal title="حذف دائمی درخواست" subtitle="این عملیات قابل بازگشت نیست." onClose={close} busy={deleting}>
    <div className={styles.dialogBody}>
      <div className={styles.deleteWarning}>
        <TriangleAlert size={22} strokeWidth={1.7} aria-hidden="true" />
        <p>با تأیید حذف، این درخواست به‌همراه سرویس‌های انتخاب‌شده و تمام سوابق پیگیری آن برای همیشه حذف می‌شود.</p>
      </div>
      <dl className={styles.detailMeta}>
        <div><dt>نام متقاضی</dt><dd>{request.name}</dd></div>
        <div><dt>شماره تماس</dt><dd><span className={styles.phone}>{request.phone}</span></dd></div>
      </dl>
      {error ? <p className={styles.formError} role="alert">{error}</p> : null}
    </div>
    <footer className={styles.dialogFooter}>
      <button ref={cancelButton} className={styles.button} type="button" disabled={deleting} onClick={close}>انصراف</button>
      <button className={`${styles.button} ${styles.dangerButton}`} type="button" disabled={deleting} onClick={remove}>
        {deleting ? <LoaderCircle size={17} className={styles.spin} aria-hidden="true" /> : <Trash2 size={17} aria-hidden="true" />}
        {deleting ? "در حال حذف…" : "حذف دائمی درخواست"}
      </button>
    </footer>
  </Modal>;
}
