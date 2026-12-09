"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LoaderCircle } from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/admin/api";
import { useAdminAuth } from "@/lib/admin/auth-context";
import { Modal } from "./ui";
import styles from "./Admin.module.css";

export default function PasswordDialog({ onClose }: { onClose: () => void }) {
  const { clearSession, routes } = useAdminAuth();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    if (newPassword.length < 8 || newPassword.length > 128) { setError("رمز جدید باید بین ۸ تا ۱۲۸ نویسه باشد."); return; }
    if (newPassword !== confirmation) { setError("رمز جدید و تکرار آن یکسان نیستند."); return; }
    savingRef.current = true;
    setSaving(true); setError("");
    try {
      await apiFetch<{ ok: boolean }>("auth/password", { method: "PUT", body: JSON.stringify({ currentPassword, newPassword }) });
      setCurrentPassword(""); setNewPassword(""); setConfirmation("");
      clearSession();
      router.replace(`${routes.login}?password=changed`);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return <Modal title="تغییر رمز عبور" subtitle="پس از تغییر رمز، لازم است دوباره وارد پنل شوید." onClose={onClose} busy={saving}>
    <form onSubmit={save} aria-busy={saving}>
      <div className={styles.dialogBody}>
        <div className={styles.field}><label className={styles.label} htmlFor="current-password">رمز عبور فعلی</label><input id="current-password" name="currentPassword" className={styles.input} type="password" dir="ltr" autoComplete="current-password" required maxLength={128} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} disabled={saving} /></div>
        <div className={styles.field}><label className={styles.label} htmlFor="new-password">رمز عبور جدید</label><input id="new-password" name="newPassword" className={styles.input} type="password" dir="ltr" autoComplete="new-password" required minLength={8} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} disabled={saving} aria-describedby="new-password-help" /><p className={styles.helper} id="new-password-help">بین ۸ تا ۱۲۸ نویسه؛ از یک عبارت طولانی و منحصربه‌فرد استفاده کنید.</p></div>
        <div className={styles.field}><label className={styles.label} htmlFor="confirm-password">تکرار رمز جدید</label><input id="confirm-password" name="confirmation" className={styles.input} type="password" dir="ltr" autoComplete="new-password" required minLength={8} maxLength={128} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={saving} /></div>
        {error ? <p className={styles.formError} role="alert">{error}</p> : null}
      </div>
      <footer className={styles.dialogFooter}><button className={styles.button} type="button" onClick={onClose} disabled={saving}>انصراف</button><button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? <LoaderCircle size={17} className={styles.spin} aria-hidden="true" /> : <KeyRound size={17} aria-hidden="true" />}{saving ? "در حال ذخیره…" : "تغییر رمز عبور"}</button></footer>
    </form>
  </Modal>;
}
