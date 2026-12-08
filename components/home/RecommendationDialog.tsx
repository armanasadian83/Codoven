"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import {
  catalogServices,
  recommendServices,
  type GuideAnswers,
  type ServiceId,
} from "@/lib/discovery";
import styles from "./RecommendationDialog.module.css";

type RecommendationDialogProps = {
  open: boolean;
  onClose: () => void;
  onApply: (ids: ServiceId[]) => void;
};

type Question = {
  field: keyof GuideAnswers;
  title: string;
  options: { value: GuideAnswers[keyof GuideAnswers]; label: string }[];
};

const questions: Question[] = [
  {
    field: "goal",
    title: "اولویت اصلی در سامان‌دهی کسب‌وکارتان چیست؟",
    options: [
      { value: "presence", label: "معرفی کسب‌وکار" },
      { value: "sell", label: "فروش آنلاین" },
      { value: "automate", label: "خودکارسازی کارها" },
      { value: "customers", label: "مدیریت مشتریان" },
      { value: "content", label: "مدیریت محتوا" },
    ],
  },
  {
    field: "platform",
    title: "کاربران از کجا به راهکار دسترسی خواهند داشت؟",
    options: [
      { value: "web", label: "وب‌سایت و مرورگر" },
      { value: "telegram", label: "تلگرام" },
      { value: "mobile", label: "اپلیکیشن موبایل" },
      { value: "unsure", label: "هنوز مطمئن نیستم" },
    ],
  },
  {
    field: "audience",
    title: "برای چه نوع کسب‌وکاری راهکار می‌خواهید؟",
    options: [
      { value: "organization", label: "سازمان" },
      { value: "shop", label: "فروشگاه" },
      { value: "company", label: "شرکت" },
    ],
  },
];

const persianNumbers = ["۱", "۲", "۳"];

export default function RecommendationDialog({
  open,
  onClose,
  onApply,
}: RecommendationDialogProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<GuideAnswers>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const questionRef = useRef<HTMLLegendElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(0);
  const skipRestoreFocus = useRef(false);
  const id = useId();
  const question = questions[step];
  const complete = Boolean(
    answers.goal && answers.platform && answers.audience,
  );
  const recommendations =
    step === questions.length && complete
      ? recommendServices(answers as GuideAnswers)
      : [];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    skipRestoreFocus.current = false;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!dialog.open) dialog.showModal();
    headingRef.current?.focus();

    return () => {
      if (dialog.open) dialog.close();
      if (!skipRestoreFocus.current && previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (open && previousStep.current !== step) {
      if (step === questions.length) resultRef.current?.focus();
      else questionRef.current?.focus();
    }
    previousStep.current = step;
  }, [open, step]);

  function choose<Field extends keyof GuideAnswers>(
    field: Field,
    value: GuideAnswers[Field],
  ) {
    setAnswers((previous) => ({ ...previous, [field]: value }));
  }

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question || !answers[question.field]) return;
    setStep((current) => Math.min(current + 1, questions.length));
  }

  function restart() {
    setAnswers({});
    setStep(0);
  }

  function applyRecommendations() {
    skipRestoreFocus.current = true;
    if (dialogRef.current?.open) dialogRef.current.close();
    onApply(recommendations);
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-intro`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        ) {
          onClose();
        }
      }}
    >
      <div className={styles.content}>
        <button
          className={styles.close}
          type="button"
          aria-label="بستن راهنمای انتخاب"
          onClick={onClose}
        >
          <X size={21} strokeWidth={1.7} aria-hidden="true" />
        </button>
        <h2
          id={`${id}-title`}
          ref={headingRef}
          tabIndex={-1}
          className={styles.title}
        >
          برای کار منسجم‌تر، از کجا شروع کنیم؟
        </h2>
        <p id={`${id}-intro`} className={styles.intro}>
          برای سازمان، شرکت یا فروشگاه شما؛ سه سؤال کوتاه برای شناخت اولویت‌ها و
          یافتن راهکار متناسب با جریان کارتان.
        </p>

        {question ? (
          <form onSubmit={next}>
            <div className={styles.progress}>
              <span>سؤال {persianNumbers[step]} از ۳</span>
              <div className={styles.progressBars} aria-hidden="true">
                {questions.map((item, index) => (
                  <span key={item.field} data-complete={index <= step} />
                ))}
              </div>
            </div>
            <fieldset className={styles.fieldset}>
              <legend
                ref={questionRef}
                tabIndex={-1}
                className={styles.question}
              >
                {question.title}
              </legend>
              <div className={styles.options}>
                {question.options.map(({ value, label }) => (
                  <label className={styles.option} key={value}>
                    <input
                      type="radio"
                      name={`${id}-${question.field}`}
                      value={value}
                      checked={answers[question.field] === value}
                      onChange={() => choose(question.field, value)}
                    />
                    <span>{label}</span>
                    <Check
                      size={18}
                      strokeWidth={1.8}
                      className={styles.choiceCheck}
                      aria-hidden="true"
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <div className={styles.actions}>
              <button
                className={styles.primary}
                type="submit"
                disabled={!answers[question.field]}
              >
                {step === questions.length - 1 ? "دیدن پیشنهادها" : "مرحله بعد"}
                <ArrowLeft size={18} strokeWidth={1.7} aria-hidden="true" />
              </button>
              {step > 0 ? (
                <button
                  className={styles.secondary}
                  type="button"
                  onClick={() => setStep((current) => current - 1)}
                >
                  <ArrowRight size={17} strokeWidth={1.7} aria-hidden="true" />
                  مرحله قبل
                </button>
              ) : null}
            </div>
          </form>
        ) : (
          <div className={styles.results}>
            <h3 ref={resultRef} tabIndex={-1} className={styles.resultTitle}>
              پیشنهادهای اولیه برای شما
            </h3>
            <ul className={styles.recommendations}>
              {recommendations.map((serviceId, index) => {
                const service = catalogServices.find(
                  (item) => item.id === serviceId,
                );
                if (!service) return null;
                return (
                  <li key={service.id}>
                    <span className={styles.resultNumber} aria-hidden="true">
                      {persianNumbers[index]}
                    </span>
                    <div>
                      <h4>{service.title}</h4>
                      <p>{service.summary}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className={styles.note}>
              این پیشنهادها نقطه شروع گفتگو هستند؛ ترکیب مناسب راهکارها با شناخت
              فرایندها، تیم‌ها و سامانه‌های فعلی شما مشخص می‌شود.
            </p>
            <div className={styles.actions}>
              <button
                className={styles.primary}
                type="button"
                onClick={applyRecommendations}
              >
                نمایش این راهکارها
                <ArrowLeft size={18} strokeWidth={1.7} aria-hidden="true" />
              </button>
              <button
                className={styles.secondary}
                type="button"
                onClick={restart}
              >
                شروع دوباره
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
