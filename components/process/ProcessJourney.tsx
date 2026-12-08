"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpLeft, Check } from "lucide-react";
import { processSteps, type ProcessStepId } from "@/lib/process";
import styles from "./ProcessJourney.module.css";

const number = new Intl.NumberFormat("fa-IR");
const summaries: Record<ProcessStepId, string> = {
  discovery: "شناخت فرایندها و نقش‌ها",
  scope: "توافق بر نسخه اول",
  design: "تصویر روشن پیش از اجرا",
  build: "بازخورد در مسیر ساخت",
  launch: "آمادگی برای استفاده روزمره",
};

export default function ProcessJourney() {
  const [active, setActive] = useState(0);
  const navViewport = useRef<HTMLDivElement>(null);
  const stepButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(false);
  const step = processSteps[active];

  useEffect(() => {
    const viewport = navViewport.current;
    const button = stepButtons.current[active];
    if (viewport && button && viewport.scrollWidth > viewport.clientWidth) {
      const bounds = viewport.getBoundingClientRect();
      const selectedBounds = button.getBoundingClientRect();
      if (selectedBounds.left < bounds.left || selectedBounds.right > bounds.right) {
        viewport.scrollBy({
          left: selectedBounds.left + selectedBounds.width / 2 - bounds.left - bounds.width / 2,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      }
    }
    if (focusHeading.current) {
      heading.current?.focus();
      focusHeading.current = false;
    }
  }, [active]);

  function showStep(index: number, moveFocus = false) {
    if (index < 0 || index >= processSteps.length || index === active) return;
    focusHeading.current = moveFocus;
    setActive(index);
  }

  return (
    <section id="journey" className={`container ${styles.section}`} aria-labelledby="journey-title">
      <h2 id="journey-title" className={styles.sectionTitle}>
        هر مرحله، یک قدم به ساختاری منسجم‌تر.
      </h2>
      <div className={styles.workspace}>
        <nav className={styles.navigation} aria-label="مراحل همکاری با کدوون">
          <div className={styles.navViewport} ref={navViewport}>
            <ol className={styles.steps}>
              {processSteps.map((item, index) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={styles.stepButton}
                    data-active={index === active}
                    aria-label={item.label}
                    aria-current={index === active ? "step" : undefined}
                    aria-controls="journey-detail"
                    aria-describedby={`journey-step-summary-${item.id}`}
                    onClick={() => showStep(index)}
                    ref={(element) => { stepButtons.current[index] = element; }}
                  >
                    <span className={styles.stepNumber} aria-hidden="true">{number.format(index + 1)}</span>
                    <span className={styles.stepText}>
                      <strong>{item.label}</strong>
                      <small id={`journey-step-summary-${item.id}`}>{summaries[item.id]}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div id="journey-detail" className={styles.panel} role="region" aria-labelledby="journey-detail-title">
          <div key={step.id} className={styles.panelContent}>
            <p className={styles.progress} role="status" aria-live="polite">
              مرحله {number.format(active + 1)} از {number.format(processSteps.length)}
              <span className="sr-only">: {step.label}</span>
            </p>
            <h3 id="journey-detail-title" ref={heading} tabIndex={-1}>{step.title}</h3>
            <p className={styles.description}>{step.description}</p>

            <div className={styles.responsibilities}>
              <div>
                <h4>نقش کدوون</h4>
                <ul>
                  {step.codovenTasks.map((task) => (
                    <li key={task}><Check size={18} strokeWidth={1.8} aria-hidden="true" /><span>{task}</span></li>
                  ))}
                </ul>
              </div>
              <div>
                <h4>همراهی شما</h4>
                <ul>
                  {step.clientTasks.map((task) => (
                    <li key={task}><Check size={18} strokeWidth={1.8} aria-hidden="true" /><span>{task}</span></li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={styles.outputs}>
              <h4>خروجی این مرحله</h4>
              <ul>{step.outputs.map((output) => <li key={output}>{output}</li>)}</ul>
            </div>
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.previous} disabled={active === 0} onClick={() => showStep(active - 1, true)}>
              <ArrowRight size={18} aria-hidden="true" />مرحله قبل
            </button>
            {active < processSteps.length - 1 ? (
              <button type="button" className={styles.next} onClick={() => showStep(active + 1, true)}>
                مرحله بعد<ArrowLeft size={18} aria-hidden="true" />
              </button>
            ) : (
              <Link href="/contact" className={styles.next}>
                شروع مسیر همکاری<ArrowUpLeft size={19} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
