"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import styles from "./ServiceChecklist.module.css";

type ServiceChecklistProps = {
  serviceId: string;
  serviceTitle: string;
  questions: readonly string[];
  deliverables: readonly string[];
};

const number = new Intl.NumberFormat("fa-IR");

export default function ServiceChecklist({
  serviceId,
  serviceTitle,
  questions,
  deliverables,
}: ServiceChecklistProps) {
  const [preparedService, setPreparedService] = useState<string | null>(null);

  function downloadChecklist() {
    const content = [
      "چک‌لیست بررسی نیازها — کدوون | Codoven",
      serviceTitle,
      "",
      "پرسش‌های پیشنهادی برای جلسه بررسی نیازها",
      "",
      ...questions.slice(0, 3).flatMap((question, index) => [
        `${number.format(index + 1)}. ${question}`,
        "پاسخ:",
        "................................................................",
        "................................................................",
        "",
      ]),
      "خروجی‌های مورد انتظار برای بررسی محدوده پروژه",
      "",
      ...deliverables.map((item) => `□ ${item}`),
      "",
      "یادداشت‌های تیم",
      "................................................................",
      "................................................................",
      "",
      "این چک‌لیست برای آماده‌سازی جلسه بررسی نیازهاست؛ محدوده نهایی، اتصال‌ها و خروجی‌های پروژه پس از بررسی مشترک مشخص می‌شوند.",
    ].join("\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF", content], { type: "text/plain;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `codoven-${serviceId}-checklist.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setPreparedService(serviceId);
  }

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={`button button-primary ${styles.button}`}
        onClick={downloadChecklist}
      >
        دریافت چک‌لیست این سرویس
        <Download size={20} strokeWidth={1.7} aria-hidden="true" />
      </button>
      <p
        className={styles.caption}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {preparedService === serviceId
          ? "فایل چک‌لیست آماده شد."
          : "برای جلسه بررسی نیازها آماده شوید."}
      </p>
    </div>
  );
}
