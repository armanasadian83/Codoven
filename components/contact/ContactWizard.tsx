"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Check, CheckCheck, Cpu, Globe, Laptop,
  Layers, LoaderCircle, Pencil, Phone, Send, Smartphone, UserRound, Users,
  type LucideIcon,
} from "lucide-react";
import { services } from "@/lib/services";
import {
  contactSteps, initialContactFields, normalizePhone, validateContactStep,
  type ContactFields,
} from "@/lib/contact-form";
import styles from "./ContactWizard.module.css";
import { apiFetch, errorMessage } from "@/lib/admin/api";

const icons: Record<(typeof services)[number]["icon"], LucideIcon> = {
  laptop: Laptop, send: Send, cpu: Cpu, phone: Smartphone,
  globe: Globe, layers: Layers, users: Users,
};
const number = new Intl.NumberFormat("fa-IR", { useGrouping: false });
const fieldIds = ["contact-name", "contact-phone", "contact-services", "contact-description"];

export default function ContactWizard() {
  const [fields, setFields] = useState<ContactFields>(initialContactFields);
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [direction, setDirection] = useState("forward");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const submittingRef = useRef(false);
  const submissionKey = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hasMounted = useRef(false);
  const current = contactSteps[step];
  const selected = services.filter((service) => fields.services.includes(service.id));

  useEffect(() => {
    if (hasMounted.current) heading.current?.focus();
    hasMounted.current = true;
  }, [step, complete]);

  function update<K extends keyof ContactFields>(key: K, value: ContactFields[K]) {
    setFields((previous) => ({ ...previous, [key]: value }));
    setError("");
    setSubmitError("");
    submissionKey.current = null;
  }

  function goTo(next: number) {
    if (submittingRef.current) return;
    setDirection(next < step ? "backward" : "forward");
    setError("");
    setSubmitError("");
    setComplete(false);
    setStep(next);
  }

  function showError(atStep: number, message: string) {
    setStep(atStep);
    setError(message);
    requestAnimationFrame(() => {
      const field = document.getElementById(fieldIds[atStep]);
      (field?.querySelector("input") ?? field)?.focus();
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    if (step < 4) {
      const message = validateContactStep(step, fields);
      if (message) {
        showError(step, message);
        return;
      }
      setFurthest((previous) => Math.max(previous, step + 1));
      goTo(step + 1);
      return;
    }
    for (let index = 0; index < 4; index++) {
      const message = validateContactStep(index, fields);
      if (message) {
        showError(index, message);
        return;
      }
    }
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    submissionKey.current ??= crypto.randomUUID();
    try {
      await apiFetch<{ id: string; createdAt: string }>("requests", {
        method: "POST",
        body: JSON.stringify({
          name: fields.name.trim(),
          phone: normalizePhone(fields.phone),
          serviceIds: fields.services,
          description: fields.description.trim(),
          submissionKey: submissionKey.current,
        }),
      });
      setComplete(true);
    } catch (error) {
      setSubmitError(errorMessage(error));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function toggleService(id: string) {
    setFields((previous) => ({
      ...previous,
      services: previous.services.includes(id)
        ? previous.services.filter((value) => value !== id)
        : [...previous.services, id],
    }));
    setError("");
    setSubmitError("");
    submissionKey.current = null;
  }

  function startNewRequest() {
    setFields({ ...initialContactFields, services: [] });
    submissionKey.current = null;
    setComplete(false);
    setStep(0);
    setFurthest(0);
    setError("");
    setSubmitError("");
  }

  const summary = (
    <dl className={styles.summary}>
      {[
        { label: "نام و نام خانوادگی", value: fields.name.trim(), index: 0 },
        { label: "شماره تماس", value: <bdi dir="ltr">{fields.phone.trim()}</bdi>, index: 1 },
        { label: "راهکارهای انتخابی", value: <span className={styles.selectedServices}>{selected.map((service) => <span key={service.id}>{service.title}</span>)}</span>, index: 2 },
        { label: "درباره پروژه", value: fields.description.trim(), index: 3 },
      ].map(({ label, value, index }) => (
        <div key={label} className={index > 1 ? styles.fullRow : undefined}>
          <dt>
            {label}
            {!complete ? <button type="button" disabled={submitting} className={styles.edit} onClick={() => goTo(index)} aria-label={`ویرایش ${label}`}>
              <Pencil size={14} aria-hidden="true" />
              ویرایش
            </button> : null}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <section className={styles.page} aria-labelledby="contact-title">
      <div className={`container ${styles.layout}`}>
        <div className={styles.intro}>
          <h1 id="contact-title">شروع یک همکاری،<span>با یک گفتگوی ساده.</span></h1>
          <p>از چالش امروز سازمانتان بگویید؛ با هم مسیر یک راهکار منسجم را پیدا می‌کنیم.</p>
          <nav aria-label="مراحل درخواست" className={styles.stepNav}>
            <ol className={styles.steps}>
              {contactSteps.map((item, index) => (
                <li key={item.title} data-state={complete || index < step ? "done" : index === step ? "active" : "upcoming"} aria-current={!complete && index === step ? "step" : undefined}>
                  <button type="button" disabled={complete || submitting || index > furthest} onClick={() => goTo(index)}>
                    <span className={styles.stepNumber} aria-hidden="true">{complete || index < step ? <Check size={16} /> : number.format(index + 1)}</span>
                    <span>{item.title}</span>
                    <span className="sr-only">، مرحله {number.format(index + 1)} از ۵</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <div className={styles.formColumn}>
          <form onSubmit={handleSubmit} noValidate className={styles.panel} aria-labelledby="contact-question" aria-busy={submitting}>
            <div className={styles.progressHeader}>
              <p role="status" aria-live="polite">{complete ? "درخواست شما" : `مرحله ${number.format(step + 1)} از ۵`}</p>
              <div className={styles.progress} role="progressbar" aria-label="پیشرفت تکمیل فرم" aria-valuemin={0} aria-valuemax={5} aria-valuenow={complete ? 5 : step + 1}>
                {contactSteps.map((item, index) => <span key={item.title} data-filled={complete || index <= step} />)}
              </div>
            </div>

            <div key={complete ? "complete" : step} className={styles.stage} data-direction={direction}>
              {complete ? (
                <>
                  <span className={styles.completeIcon}><CheckCheck size={29} strokeWidth={1.6} aria-hidden="true" /></span>
                  <h2 id="contact-question" ref={heading} tabIndex={-1}>درخواست شما ثبت شد.</h2>
                  <p className={styles.hint}>{fields.name.trim()} عزیز، درخواستتان با موفقیت ثبت شد و برای بررسی در اختیار کدوون قرار گرفت.</p>
                  {summary}
                  <div className={styles.completionActions}>
                    <Link href="/" className={styles.primary}>بازگشت به خانه<ArrowLeft size={18} aria-hidden="true" /></Link>
                    <button className={styles.back} type="button" onClick={startNewRequest}>ثبت درخواست جدید</button>
                  </div>
                </>
              ) : (
                <>
                  <h2 id="contact-question" ref={heading} tabIndex={-1}>{current.question}</h2>
                  <p className={styles.hint} id="contact-hint">{current.hint}</p>

                  {step === 0 ? (
                    <div className={styles.field}>
                      <label htmlFor="contact-name">نام و نام خانوادگی</label>
                      <div className={styles.inputWrap}>
                        <UserRound size={21} strokeWidth={1.5} aria-hidden="true" />
                        <input id="contact-name" name="name" autoComplete="name" required maxLength={100} placeholder="مثلاً: علی رضایی" value={fields.name} onChange={(event) => update("name", event.target.value)} aria-invalid={Boolean(error)} aria-describedby={`contact-hint${error ? " contact-error" : ""}`} />
                      </div>
                    </div>
                  ) : null}

                  {step === 1 ? (
                    <div className={styles.field}>
                      <label htmlFor="contact-phone">شماره تماس</label>
                      <div className={styles.inputWrap}>
                        <Phone size={20} strokeWidth={1.5} aria-hidden="true" />
                        <input id="contact-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required maxLength={30} placeholder="0912 345 6789" value={fields.phone} onChange={(event) => update("phone", event.target.value)} aria-invalid={Boolean(error)} aria-describedby={`contact-hint phone-hint${error ? " contact-error" : ""}`} />
                      </div>
                      <p className={styles.fieldHint} id="phone-hint">شماره موبایل یا تلفن ثابت با پیش‌شماره</p>
                    </div>
                  ) : null}

                  {step === 2 ? (
                    <fieldset className={styles.serviceFieldset} id="contact-services" aria-invalid={Boolean(error)} aria-describedby={`contact-hint${error ? " contact-error" : ""}`}>
                      <legend className="sr-only">سرویس‌های موردنیاز، انتخاب چندگانه</legend>
                      <div className={styles.serviceGrid}>
                        {services.map((service) => {
                          const Icon = icons[service.icon];
                          return (
                            <label key={service.id} className={styles.serviceOption}>
                              <input type="checkbox" name="services" value={service.id} checked={fields.services.includes(service.id)} onChange={() => toggleService(service.id)} />
                              <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
                              <span>{service.title}</span>
                              <span className={styles.checkbox} aria-hidden="true"><Check size={13} strokeWidth={2.5} /></span>
                            </label>
                          );
                        })}
                      </div>
                      <p className={styles.fieldHint} role="status">{fields.services.length ? `${number.format(fields.services.length)} راهکار انتخاب شده` : "راهکارهای مرتبط با نیازتان را انتخاب کنید."}</p>
                    </fieldset>
                  ) : null}

                  {step === 3 ? (
                    <div className={styles.field}>
                      <label htmlFor="contact-description">توضیح کوتاه درباره پروژه</label>
                      <textarea id="contact-description" name="description" required minLength={10} maxLength={2000} rows={5} placeholder="مثلاً: می‌خواهیم درخواست‌های مشتریان، پیگیری فروش و کارهای تیم در یک سامانه یکپارچه مدیریت شود…" value={fields.description} onChange={(event) => update("description", event.target.value)} aria-invalid={Boolean(error)} aria-describedby={`contact-hint description-count${error ? " contact-error" : ""}`} />
                      <p className={styles.characterCount} id="description-count">{number.format(fields.description.length)} / ۲۰۰۰ نویسه</p>
                    </div>
                  ) : null}

                  {step === 4 ? summary : null}

                  <div className={styles.errorSpace}>
                    {error ? <p id="contact-error" role="alert" className={styles.error}>{error}</p> : null}
                    {submitError ? <p role="alert" className={styles.error}>{submitError}</p> : null}
                  </div>
                  <div className={styles.actions}>
                    {step > 0 ? <button className={styles.back} disabled={submitting} type="button" onClick={() => goTo(step - 1)}><ArrowRight size={17} aria-hidden="true" />مرحله قبل</button> : <span className={styles.enterHint}>با زدن <kbd>Enter</kbd> ادامه دهید</span>}
                    <button className={styles.primary} disabled={submitting} type="submit">{submitting ? "در حال ثبت…" : step === 4 ? "ارسال درخواست" : "ادامه"}{submitting ? <LoaderCircle size={18} className={styles.spinner} aria-hidden="true" /> : step === 4 ? <Send size={18} strokeWidth={1.8} aria-hidden="true" /> : <ArrowLeft size={19} aria-hidden="true" />}</button>
                  </div>
                </>
              )}
            </div>
          </form>
          <Link className={styles.homeLink} href="/">بازگشت به خانه<ArrowLeft size={17} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
