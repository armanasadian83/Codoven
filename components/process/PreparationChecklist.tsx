"use client";

import { useId, useState } from "react";
import { processChecklist } from "@/lib/process";
import styles from "./PreparationChecklist.module.css";

const number = new Intl.NumberFormat("fa-IR");

export default function PreparationChecklist() {
  const [checked, setChecked] = useState<boolean[]>(() =>
    processChecklist.map(() => false),
  );
  const headingId = useId();
  const completed = checked.filter(Boolean).length;

  function toggle(index: number) {
    setChecked((previous) =>
      previous.map((value, position) => (position === index ? !value : value)),
    );
  }

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <h3 id={headingId}>آمادگی برای شروع</h3>
      <ul className={styles.items}>
        {processChecklist.map((item, index) => (
          <li key={item}>
            <label className={styles.item}>
              <input
                type="checkbox"
                checked={checked[index]}
                onChange={() => toggle(index)}
              />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label="آمادگی برای گفتگوی اول"
        aria-valuemin={0}
        aria-valuemax={processChecklist.length}
        aria-valuenow={completed}
      >
        {processChecklist.map((item, index) => (
          <span key={item} data-filled={index < completed} />
        ))}
      </div>
      <p className={styles.count} role="status" aria-live="polite">
        {number.format(completed)} مورد از {number.format(processChecklist.length)}{" "}
        مورد آماده است.
      </p>
    </section>
  );
}
