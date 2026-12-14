"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpLeft, Download, Pencil } from "lucide-react";
import { services } from "@/lib/services";
import styles from "./ProjectBrief.module.css";

type Fields = {
  name: string;
  contact: string;
  service: string;
  description: string;
};
type Errors = Partial<Record<keyof Fields, string>>;
const initialFields: Fields = {
  name: "",
  contact: "",
  service: "",
  description: "",
};

function normalizeDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function validate(fields: Fields): Errors {
  const errors: Errors = {};
  if (fields.name.trim().length < 2)
    errors.name = "لطفاً نام خود را وارد کنید (حداقل ۲ حرف).";
  const contact = normalizeDigits(fields.contact.trim());
  const phone = contact.replace(/[\s()\-]/g, "");
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isPhone = /^\+?\d{8,15}$/.test(phone);
  if (!isEmail && !isPhone)
    errors.contact = "یک شماره تماس معتبر یا نشانی ایمیل وارد کنید.";
  if (!services.some((service) => service.id === fields.service))
    errors.service = "لطفاً یک سرویس را انتخاب کنید.";
  if (fields.description.trim().length < 10)
    errors.description = "لطفاً پروژه‌تان را کمی توضیح دهید (حداقل ۱۰ حرف).";
  return errors;
}

export default function ProjectBrief() {
  const [fields, setFields] = useState<Fields>(initialFields);
  const [errors, setErrors] = useState<Errors>({});
  const [reviewing, setReviewing] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const wasReviewing = useRef(false);
  const selectedService = services.find(
    (service) => service.id === fields.service,
  );

  useEffect(() => {
    if (reviewing) reviewHeading.current?.focus();
    else if (wasReviewing.current) nameInput.current?.focus();
    wasReviewing.current = reviewing;
  }, [reviewing]);

  function update(field: keyof Fields, value: string) {
    setFields((previous) => ({ ...previous, [field]: value }));
    if (errors[field])
      setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(fields);
    setErrors(nextErrors);
    const firstError = (Object.keys(nextErrors) as (keyof Fields)[])[0];
    if (firstError) {
      requestAnimationFrame(() =>
        document.getElementById(`brief-${firstError}`)?.focus(),
      );
      return;
    }
    setDownloaded(false);
    setReviewing(true);
  }

  function downloadBrief() {
    const content = [
      "درخواست پروژه — کدوون | Codoven",
      "",
      `نام: ${fields.name.trim()}`,
      `راه ارتباطی: ${fields.contact.trim()}`,
      `سرویس موردنظر: ${selectedService?.title ?? ""}`,
      "",
      "درباره پروژه:",
      fields.description.trim(),
      "",
      "این فایل خلاصه درخواست پروژه است و از طریق وب‌سایت ارسال نشده است.",
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", content], { type: "text/plain;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "codoven-project-brief.txt";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloaded(true);
  }

  function fieldError(field: keyof Fields) {
    return errors[field] ? (
      <span className={styles.error} id={`brief-${field}-error`}>
        {errors[field]}
      </span>
    ) : null;
  }

  if (reviewing) {
    return (
      <div className={styles.review}>
        <h3 ref={reviewHeading} tabIndex={-1} className={styles.reviewHeading}>
          خلاصه پروژه شما
        </h3>
        <p className={styles.reviewIntro}>
          درخواستتان آماده است. می‌توانید آن را بررسی و به‌صورت فایل دریافت
          کنید.
        </p>
        <dl className={styles.summary}>
          <div>
            <dt>نام شما</dt>
            <dd>{fields.name.trim()}</dd>
          </div>
          <div>
            <dt>راه ارتباطی</dt>
            <dd>
              <bdi>{fields.contact.trim()}</bdi>
            </dd>
          </div>
          <div>
            <dt>سرویس موردنظر</dt>
            <dd>{selectedService?.title}</dd>
          </div>
          <div>
            <dt>درباره پروژه</dt>
            <dd className={styles.description}>{fields.description.trim()}</dd>
          </div>
        </dl>
        <button type="button" className={styles.submit} onClick={downloadBrief}>
          دریافت فایل درخواست
          <Download size={20} strokeWidth={1.7} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.edit}
          onClick={() => setReviewing(false)}
        >
          ویرایش درخواست
          <Pencil size={17} strokeWidth={1.7} aria-hidden="true" />
        </button>
        <p className={styles.note} role="status">
          {downloaded
            ? "فایل درخواست آماده دریافت شد. اطلاعاتی ارسال نشده است."
            : "این خلاصه فقط برای شما آماده شده و اطلاعاتی ارسال نشده است."}
        </p>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.field}>
        <label htmlFor="brief-name">نام شما</label>
        <input
          ref={nameInput}
          id="brief-name"
          name="name"
          autoComplete="name"
          required
          maxLength={100}
          placeholder="نام و نام خانوادگی"
          value={fields.name}
          onChange={(event) => update("name", event.target.value)}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "brief-name-error" : undefined}
        />
        {fieldError("name")}
      </div>
      <div className={styles.field}>
        <label htmlFor="brief-contact">راه ارتباطی</label>
        <input
          id="brief-contact"
          name="contact"
          autoComplete="off"
          type="text"
          required
          maxLength={150}
          placeholder="شماره تماس یا ایمیل"
          value={fields.contact}
          onChange={(event) => update("contact", event.target.value)}
          aria-invalid={Boolean(errors.contact)}
          aria-describedby={errors.contact ? "brief-contact-error" : undefined}
        />
        {fieldError("contact")}
      </div>
      <div className={styles.field}>
        <label htmlFor="brief-service">سرویس موردنظر</label>
        <select
          id="brief-service"
          name="service"
          required
          value={fields.service}
          onChange={(event) => update("service", event.target.value)}
          aria-invalid={Boolean(errors.service)}
          aria-describedby={errors.service ? "brief-service-error" : undefined}
        >
          <option value="" disabled>
            چه راهکاری نیاز دارید؟
          </option>
          {services.map((service) => (
            <option value={service.id} key={service.id}>
              {service.title}
            </option>
          ))}
        </select>
        {fieldError("service")}
      </div>
      <div className={styles.field}>
        <label htmlFor="brief-description">درباره پروژه</label>
        <textarea
          id="brief-description"
          name="description"
          required
          minLength={10}
          maxLength={4000}
          rows={4}
          placeholder="ایده، نیاز یا چالشی که می‌خواهید حل کنید…"
          value={fields.description}
          onChange={(event) => update("description", event.target.value)}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? "brief-description-error" : undefined
          }
        />
        {fieldError("description")}
      </div>
      <button type="submit" className={styles.submit}>
        آماده‌سازی درخواست
        <ArrowUpLeft size={23} strokeWidth={1.7} aria-hidden="true" />
      </button>
      <p className={styles.note}>
        این فرم خلاصه درخواست شما را آماده می‌کند؛ اطلاعاتی ارسال نمی‌شود.
      </p>
    </form>
  );
}
