"use client";

import { useRef, useState } from "react";
import { LoaderCircle, Plus, Save } from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/admin/api";
import type { AdminRecord, AdminRole } from "@/lib/admin/types";
import { adminRoles } from "@/lib/admin/types";
import { Modal } from "./ui";
import { normalizePhone, validName, validPhone } from "./validation";
import styles from "./Admin.module.css";

export default function AdminDialog({ admin, onClose, onSaved }: { admin: AdminRecord | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(admin?.name ?? "");
  const [email, setEmail] = useState(admin?.email ?? "");
  const [phone, setPhone] = useState(admin?.phone ?? "");
  const [role, setRole] = useState<AdminRole>(admin?.role ?? "admin");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    if (!validName(name.trim())) { setError("نام ادمین باید بین ۲ تا ۱۰۰ نویسه و شامل حداقل دو حرف باشد."); return; }
    const normalizedPhone = normalizePhone(phone);
    if (normalizedPhone && !validPhone(normalizedPhone)) { setError("شماره تماس باید شامل ۸ تا ۱۵ رقم باشد؛ پیش‌شماره بین‌المللی با + نیز پذیرفته می‌شود."); return; }
    savingRef.current = true;
    setSaving(true); setError("");
    try {
      await apiFetch<AdminRecord>(admin ? `admins/${encodeURIComponent(admin.id)}` : "admins", {
        method: admin ? "PATCH" : "POST",
        body: JSON.stringify({ name: name.trim(), email: email.trim(), phone: normalizedPhone, role }),
      });
      onSaved();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return <Modal title={admin ? "ویرایش ادمین" : "افزودن ادمین"} subtitle="اطلاعات عضو تیم و نقش او را مشخص کنید." onClose={onClose} busy={saving}>
    <form onSubmit={save}>
      <div className={styles.dialogBody}>
        <div className={styles.formGrid}>
          <div className={`${styles.field} ${styles.fullWidth}`}>
            <label htmlFor="admin-name" className={styles.label}>نام و نام خانوادگی</label>
            <input id="admin-name" className={styles.input} value={name} onChange={(event) => setName(event.target.value)} disabled={saving} required minLength={2} maxLength={100} autoComplete="name" placeholder="نام عضو تیم" />
          </div>
          <div className={`${styles.field} ${styles.fullWidth}`}>
            <label htmlFor="admin-email" className={styles.label}>ایمیل</label>
            <input id="admin-email" className={styles.input} value={email} onChange={(event) => setEmail(event.target.value)} disabled={saving} required type="email" maxLength={254} autoComplete="email" dir="ltr" placeholder="name@example.com" />
            <p className={styles.helper}>ایمیل هر ادمین باید منحصربه‌فرد باشد.</p>
          </div>
          <div className={styles.field}>
            <label htmlFor="admin-phone" className={styles.label}>شماره تماس <small>اختیاری</small></label>
            <input id="admin-phone" className={styles.input} value={phone} onChange={(event) => setPhone(event.target.value)} disabled={saving} type="tel" maxLength={30} autoComplete="tel" dir="ltr" placeholder="شماره تماس" />
          </div>
          <div className={styles.field}>
            <label htmlFor="admin-role" className={styles.label}>نقش</label>
            <select id="admin-role" className={styles.select} value={role} onChange={(event) => setRole(event.target.value as AdminRole)} disabled={saving}>{adminRoles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
          </div>
        </div>
        {error ? <p className={styles.formError} role="alert">{error}</p> : null}
      </div>
      <footer className={styles.dialogFooter}>
        <button className={styles.button} type="button" onClick={onClose} disabled={saving}>انصراف</button>
        <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? <LoaderCircle size={17} className={styles.spin} aria-hidden="true" /> : admin ? <Save size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}{saving ? "در حال ذخیره…" : admin ? "ذخیره تغییرات" : "افزودن ادمین"}</button>
      </footer>
    </form>
  </Modal>;
}
