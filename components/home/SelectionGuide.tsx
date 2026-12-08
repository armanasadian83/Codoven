"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";
import styles from "./SelectionGuide.module.css";

const steps = [
  {
    label: "هدف پروژه",
    number: "۱",
    heading: "از جریان کار سازمان شروع کنید.",
    description:
      "درخواست‌ها از کجا وارد می‌شوند، میان کدام تیم‌ها جابه‌جا می‌شوند و کجا بی‌پیگیری می‌مانند؟ شناخت این جریان، مبنای طراحی راهکار است.",
    checklist: [
      "مراحل فرایند فعلی را ترسیم کنید.",
      "گلوگاه‌ها و دوباره‌کاری‌ها را مشخص کنید.",
      "برای بهبود فرایند، معیار روشنی تعیین کنید.",
    ],
  },
  {
    label: "شناخت کاربران",
    number: "۲",
    heading: "نقش‌ها و ارتباط تیم‌ها را روشن کنید.",
    description:
      "مشتری، کارشناس و مدیر، هرکدام بخشی از یک جریان مشترک هستند. مسئولیت‌ها، دسترسی‌ها و شیوه تحویل کار میان نقش‌ها را مشخص کنید.",
    checklist: [
      "نقش‌ها و نیازهای هر گروه را مشخص کنید.",
      "سطح دسترسی و مسئولیت هر نقش را بنویسید.",
      "مسیر تحویل و پیگیری کار میان تیم‌ها را روشن کنید.",
    ],
  },
  {
    label: "انتخاب راهکار",
    number: "۳",
    heading: "راهکار را به ساختار فعلی پیوند بزنید.",
    description:
      "راهکار تازه باید جای خود را در جریان کار پیدا کند. داده‌ها، سامانه‌های فعلی و اتصال‌های لازم را پیش از انتخاب وب‌سایت، اتوماسیون یا نرم‌افزار بررسی کنید.",
    checklist: [
      "سامانه‌ها و منابع اطلاعات فعلی را فهرست کنید.",
      "اتصال‌ها و مسیر تبادل داده را مشخص کنید.",
      "تناسب هر راهکار با فرایندهای سازمان را بسنجید.",
    ],
  },
  {
    label: "تعیین دامنه",
    number: "۴",
    heading: "یک فرایند مشخص را نقطه شروع قرار دهید.",
    description:
      "از بخشی آغاز کنید که برای تیم‌ها اولویت دارد. امکانات ضروری، مسئول تصمیم‌گیری و محدوده نسخه اول را مشخص کنید تا مسیر اجرا روشن باشد.",
    checklist: [
      "فرایند و امکانات ضروری نسخه اول را مشخص کنید.",
      "اولویت‌ها و محدودیت‌های زمان و بودجه را بنویسید.",
      "خروجی‌ها را با مسئولان فرایند مرور کنید.",
    ],
  },
  {
    label: "برنامه توسعه",
    number: "۵",
    heading: "برای استقرار، مسئولیت‌های روشن تعریف کنید.",
    description:
      "راهکار زمانی وارد کار روزمره می‌شود که تیم‌ها روش استفاده و مسئولیت خود را بدانند. برای آزمایش، آموزش، نگهداری و توسعه بعدی برنامه داشته باشید.",
    checklist: [
      "مسئول پیگیری و نگهداری راهکار را تعیین کنید.",
      "راهکار را با سناریوهای واقعی تیم آزمایش کنید.",
      "برای آموزش کاربران و دریافت بازخورد برنامه بریزید.",
    ],
  },
] as const;

export default function SelectionGuide() {
  const [active, setActive] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function activate(index: number) {
    setActive(index);
    tabs.current[index]?.focus();
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
        next = (index + 1) % steps.length;
        break;
      case "ArrowRight":
        next = (index - 1 + steps.length) % steps.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = steps.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    activate(next);
  }

  return (
    <section className={styles.section} aria-labelledby={`${id}-heading`}>
      <div className={`container ${styles.content}`}>
        <div className={styles.heading}>
          <h2 id={`${id}-heading`}>از شناخت سازمان تا ساخت راهکار</h2>
          <p>ساختار منسجم، با شناخت فرایندها و نقش‌ها شکل می‌گیرد.</p>
        </div>
        <div className={styles.tabsViewport}>
          <div
            className={styles.tabs}
            role="tablist"
            aria-label="مراحل انتخاب راهکار"
            aria-orientation="horizontal"
          >
            {steps.map((step, index) => (
              <button
                className={styles.tab}
                id={`${id}-tab-${index}`}
                key={step.label}
                ref={(element) => {
                  tabs.current[index] = element;
                }}
                type="button"
                role="tab"
                aria-selected={active === index}
                aria-controls={`${id}-panel-${index}`}
                tabIndex={active === index ? 0 : -1}
                onClick={() => setActive(index)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              >
                <span className={styles.number} aria-hidden="true">
                  {step.number}
                </span>
                <span>{step.label}</span>
              </button>
            ))}
          </div>
        </div>
        {steps.map((step, index) => (
          <div
            className={styles.panel}
            id={`${id}-panel-${index}`}
            key={step.label}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${index}`}
            hidden={active !== index}
            tabIndex={0}
          >
            <div className={styles.explanation}>
              <h3>{step.heading}</h3>
              <p>{step.description}</p>
            </div>
            <div className={styles.actions}>
              <ul className={styles.checklist}>
                {step.checklist.map((item) => (
                  <li key={item}>
                    <span className={styles.checkIcon}>
                      <Check size={19} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                className={styles.next}
                type="button"
                onClick={() => activate((index + 1) % steps.length)}
              >
                {index === steps.length - 1 ? "شروع دوباره" : "مرحله بعد"}
                {index === steps.length - 1 ? (
                  <RotateCcw size={19} aria-hidden="true" />
                ) : (
                  <ArrowLeft size={20} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
