"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import Wordmark from "@/components/Wordmark";
import { errorMessage } from "@/lib/admin/api";
import { safeAdminDestination } from "@/lib/admin/navigation";
import { AuthLoading } from "./AdminAuth";
import { useAdminAuth } from "@/lib/admin/auth-context";
import styles from "./AdminLogin.module.css";

export default function AdminLogin() {
  const { admin, login, sessionExpired, routes } = useAdminAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [passwordChanged, setPasswordChanged] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setPasswordChanged(params.get("password") === "changed");
    if (admin) router.replace(safeAdminDestination(params.get("next"), routes.dashboard, admin.role));
  }, [admin, router, routes]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true); setError("");
    try {
      await login(email, password);
      setPassword("");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  if (admin) return <AuthLoading />;

  return <main id="main" className={styles.page} tabIndex={-1}>
    <div className={styles.topbar}><Link href="/" aria-label="کدوون، خانه"><Wordmark /></Link><Link href="/" className={styles.siteLink}>بازگشت به سایت<ArrowLeft size={17} aria-hidden="true" /></Link></div>
    <div className={styles.layout}>
      <section className={styles.intro} aria-labelledby="login-intro-title">
        <span className={styles.eyebrow}>پنل مدیریت کدوون</span>
        <h1 id="login-intro-title">یک فضای منسجم<br />برای مدیریت <span>همکاری‌ها.</span></h1>
        <p>درخواست‌ها را پیگیری کنید، کارهای تیم را سازمان دهید و مسیر هر همکاری را روشن نگه دارید.</p>
        <div className={styles.illustration} aria-hidden="true"><div className={styles.orbit} /><div className={styles.lock}><ShieldCheck size={52} strokeWidth={1.2} /></div><span className={styles.dot} /><span className={styles.smallLock}><KeyRound size={20} strokeWidth={1.5} /></span></div>
        <div className={styles.introFoot}><LockKeyhole size={17} strokeWidth={1.7} aria-hidden="true" /><span>ورود فقط برای اعضای مجاز تیم</span></div>
      </section>
      <section className={styles.panel} aria-labelledby="login-title">
        <span className={styles.panelIcon}><LockKeyhole size={25} strokeWidth={1.6} aria-hidden="true" /></span>
        <h2 id="login-title">خوش آمدید</h2><p className={styles.description}>برای ورود به پنل، اطلاعات حساب خود را وارد کنید.</p>
        {passwordChanged ? <p className={styles.success} role="status">رمز عبور تغییر کرد. با رمز جدید وارد شوید.</p> : null}
        {sessionExpired ? <p className={styles.notice} role="status">نشست شما پایان یافته است. برای ادامه دوباره وارد شوید.</p> : null}
        <form onSubmit={submit} className={styles.form} aria-busy={busy}>
          <div className={styles.field}>
            <label htmlFor="login-email">ایمیل</label>
            <div className={styles.inputWrap}><Mail size={18} strokeWidth={1.6} aria-hidden="true" /><input id="login-email" name="email" type="email" autoComplete="username" dir="ltr" required maxLength={254} value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} disabled={busy} placeholder="name@company.com" aria-describedby={error ? "login-error" : undefined} /></div>
          </div>
          <div className={styles.field}>
            <label htmlFor="login-password">رمز عبور</label>
            <div className={`${styles.inputWrap} ${styles.passwordWrap}`}><KeyRound size={18} strokeWidth={1.6} aria-hidden="true" /><input id="login-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" dir="ltr" required maxLength={128} value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} disabled={busy} aria-describedby={error ? "login-error" : undefined} /><button type="button" className={styles.visibility} onClick={() => setVisible((previous) => !previous)} disabled={busy} aria-label={visible ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}>{visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</button></div>
          </div>
          {error ? <p className={styles.error} id="login-error" role="alert">{error}</p> : null}
          <button type="submit" className={styles.submit} disabled={busy}>{busy ? <LoaderCircle size={19} className={styles.spinner} aria-hidden="true" /> : null}{busy ? "در حال ورود…" : "ورود به پنل مدیریت"}{!busy ? <ArrowLeft size={19} aria-hidden="true" /> : null}</button>
        </form>
        <p className={styles.help}>برای دریافت یا بازیابی دسترسی، با مدیر سامانه هماهنگ کنید.</p>
      </section>
    </div>
    <p className={styles.footer} dir="ltr">© {new Date().getFullYear()} Codoven · Powered by Codoven</p>
  </main>;
}
