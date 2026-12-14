"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight, ArrowUpLeft, Check, ChevronDown, Cpu, Globe,
  Laptop, Layers, Link2, Plus, RotateCcw, Send, Smartphone, Users, X,
  type LucideIcon,
} from "lucide-react";
import { catalogServices, type ServiceId } from "@/lib/discovery";
import {
  comparisonGroups, comparisonPresets, DEFAULT_COMPARE_IDS,
  getComparisonHref, getVisibleComparisonRows, MAX_COMPARE_SERVICES,
  type ComparisonGroup,
} from "@/lib/comparison";
import ServicePicker from "./ServicePicker";
import styles from "./ComparisonWorkspace.module.css";

const icons: Record<(typeof catalogServices)[number]["icon"], LucideIcon> = {
  laptop: Laptop, send: Send, cpu: Cpu, phone: Smartphone,
  globe: Globe, layers: Layers, users: Users,
};
const number = new Intl.NumberFormat("fa-IR");
const positions = ["اول", "دوم", "سوم"];

type ComparisonConfig = {
  ids: ServiceId[];
  group: ComparisonGroup;
  differencesOnly: boolean;
};

export default function ComparisonWorkspace({
  initialIds,
  initialGroup,
  initialDifferencesOnly,
}: {
  initialIds: ServiceId[];
  initialGroup: ComparisonGroup;
  initialDifferencesOnly: boolean;
}) {
  const [config, setConfig] = useState<ComparisonConfig>({
    ids: initialIds,
    group: initialGroup,
    differencesOnly: initialDifferencesOnly,
  });
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [manualLink, setManualLink] = useState("");
  const { ids, group, differencesOnly } = config;
  const selected = ids.map((id) => catalogServices.find((service) => service.id === id)!);
  const rows = getVisibleComparisonRows(ids, group, differencesOnly);
  const slots = [0, 1, 2].map((index) => selected[index]);

  useEffect(() => {
    window.history.replaceState(null, "", getComparisonHref(ids, differencesOnly, group));
  }, [ids, differencesOnly, group]);

  function update(patch: Partial<ComparisonConfig>) {
    setConfig((previous) => {
      const next = { ...previous, ...patch };
      if (next.ids.length < 2) next.differencesOnly = false;
      return next;
    });
    setNotice("");
    setManualLink("");
  }

  function chooseService(id: ServiceId) {
    if (pickerIndex === null || ids.includes(id)) return;
    const index = Math.min(pickerIndex, ids.length);
    const next = [...ids];
    next[index] = id;
    update({ ids: next.slice(0, MAX_COMPARE_SERVICES) });
    setPickerIndex(null);
    requestAnimationFrame(() => document.getElementById(`compare-change-${index}`)?.focus());
  }

  function removeService(id: ServiceId) {
    update({ ids: ids.filter((value) => value !== id) });
    requestAnimationFrame(() => document.getElementById("compare-add")?.focus());
  }

  function clearSelection() {
    update({ ids: [] });
    requestAnimationFrame(() => document.getElementById("compare-empty-add")?.focus());
  }

  async function copyLink() {
    const url = new URL(getComparisonHref(ids, differencesOnly, group), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setManualLink("");
      setNotice("لینک این مقایسه کپی شد.");
    } catch {
      setManualLink(url);
      setNotice("می‌توانید لینک زیر را انتخاب و کپی کنید.");
    }
  }

  return (
    <section className={`container ${styles.page}`} aria-labelledby="compare-page-title">
      <header className={styles.intro}>
        <h1 id="compare-page-title">راهکارها را آگاهانه مقایسه کنید.</h1>
        <p>تا سه راهکار را کنار هم بگذارید و تفاوت‌ها را بر اساس نیاز سازمانتان بررسی کنید.</p>
      </header>

      <div className={styles.presets}>
        <div className={styles.presetChoices} role="group" aria-label="مقایسه‌های پیشنهادی">
          <span className={styles.presetLabel}>مقایسه‌های پیشنهادی</span>
          {comparisonPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={preset.serviceIds.join(",") === ids.join(",")}
              title={preset.description}
              onClick={() => update({ ids: [...preset.serviceIds] })}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className={styles.utilityActions}>
          <button type="button" className={styles.reset} onClick={() => update({ ids: [...DEFAULT_COMPARE_IDS], group: "all", differencesOnly: false })}>
            <RotateCcw size={15} aria-hidden="true" />شروع دوباره
          </button>
          <button type="button" className={styles.copy} onClick={copyLink}>
            {notice === "لینک این مقایسه کپی شد." ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}کپی لینک
          </button>
        </div>
      </div>

      <div className={styles.selectionTools}>
        <p role="status" aria-live="polite">
          {notice || `${number.format(ids.length)} راهکار انتخاب شده${ids.length ? ` · ${number.format(rows.length)} معیار` : ""}`}
        </p>
        <button id="compare-add" className={styles.addButton} type="button" disabled={ids.length >= MAX_COMPARE_SERVICES} onClick={() => setPickerIndex(ids.length)}>
          <Plus size={17} aria-hidden="true" />افزودن راهکار
        </button>
      </div>
      {manualLink ? (
        <label className={styles.manualLink}>
          لینک این مقایسه
          <input value={manualLink} readOnly dir="ltr" onFocus={(event) => event.currentTarget.select()} />
        </label>
      ) : null}

      <div className={styles.panel}>
        <div className={styles.filters}>
          <div className={styles.groups} role="group" aria-label="فیلتر معیارهای مقایسه">
            {comparisonGroups.map((item) => (
              <button key={item.id} type="button" aria-pressed={item.id === group} onClick={() => update({ group: item.id })}>
                {item.label}
              </button>
            ))}
          </div>
          <label className={styles.differenceToggle}>
            <input type="checkbox" checked={differencesOnly} disabled={ids.length < 2} onChange={(event) => update({ differencesOnly: event.target.checked })} />
            فقط تفاوت‌ها
          </label>
        </div>

        {ids.length ? (
          <>
        <p className={styles.scrollHint}><ArrowLeftRight size={16} aria-hidden="true" />برای دیدن همه راهکارها، جدول را به چپ و راست بکشید.</p>
        <div className={styles.scrollRegion} role="region" aria-label="جدول مقایسه راهکارها" aria-describedby="compare-table-note" tabIndex={0}>
          <table className={styles.table}>
            <caption className="sr-only">مقایسه حداکثر سه سرویس کدوون از نظر کاربرد، فرایند و مسیر توسعه</caption>
            <colgroup><col className={styles.labelColumn} /><col /><col /><col /></colgroup>
            <thead>
              <tr>
                <th scope="col" className={styles.corner}>
                  <span>راهکارهای انتخابی</span>
                  <span className={styles.selectionCount}>{number.format(ids.length)} از ۳</span>
                  <button className={styles.clear} type="button" onClick={clearSelection}>پاک کردن انتخاب‌ها</button>
                </th>
                {slots.map((service, index) => {
                  const Icon = service ? icons[service.icon] : Plus;
                  return (
                    <th key={index} scope="col" className={`${styles.serviceHeader} ${!service ? styles.emptyHeader : ""}`}>
                      {service ? (
                        <>
                          <button className={styles.remove} type="button" aria-label={`حذف ${service.title} از مقایسه`} onClick={() => removeService(service.id)}><X size={17} aria-hidden="true" /></button>
                          <span className={styles.icon}><Icon size={25} strokeWidth={1.6} aria-hidden="true" /></span>
                          <h2>{service.title}</h2>
                          <p>{service.platform}</p>
                          <button id={`compare-change-${index}`} className={styles.changeButton} type="button" aria-haspopup="dialog" aria-label={`تغییر راهکار ${positions[index]}: ${service.title}`} onClick={() => setPickerIndex(index)}>
                            تغییر راهکار<ChevronDown size={16} aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <button className={styles.emptySlot} type="button" aria-haspopup="dialog" aria-label={`افزودن راهکار ${positions[index]}`} onClick={() => setPickerIndex(ids.length)}>
                          <span className={styles.plusIcon}><Plus size={25} strokeWidth={1.5} aria-hidden="true" /></span>
                          <span>افزودن راهکار</span>
                          <small>تا سه راهکار</small>
                        </button>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((row) => {
                const same = selected.length > 1 && new Set(selected.map(row.getValue)).size === 1;
                return (
                  <tr key={row.id} data-same={same}>
                    <th scope="row">{row.label}</th>
                    {slots.map((service, index) => <td key={index} className={!service ? styles.emptyCell : undefined}>{service ? row.getValue(service) : <span aria-label="راهکاری انتخاب نشده است">—</span>}</td>)}
                  </tr>
                );
              }) : (
                <tr><td colSpan={4} className={styles.emptyBody}><h3>تفاوتی در این گروه پیدا نشد.</h3><button type="button" className={styles.changeButton} onClick={() => update({ differencesOnly: false })}>نمایش همه معیارها</button></td></tr>
              )}
            </tbody>
            {ids.length ? (
              <tfoot><tr><th scope="row">بیشتر بدانید</th>{slots.map((service, index) => <td key={index}>{service ? <Link className={styles.serviceLink} href={`/services/${service.id}`} aria-label={`مشاهده سرویس ${service.title}`}>مشاهده سرویس<ArrowUpLeft size={17} aria-hidden="true" /></Link> : <span aria-hidden="true">—</span>}</td>)}</tr></tfoot>
            ) : null}
          </table>
        </div>
          </>
        ) : (
          <div className={styles.emptyState}>
            <span className={styles.emptyStateIcon}><ArrowLeftRight size={30} strokeWidth={1.5} aria-hidden="true" /></span>
            <h2>مقایسه را از نیازتان شروع کنید.</h2>
            <p>دو یا سه راهکار انتخاب کنید، یا از مقایسه‌های پیشنهادی کمک بگیرید.</p>
            <button id="compare-empty-add" type="button" className={styles.primary} onClick={() => setPickerIndex(0)}><Plus size={17} aria-hidden="true" />انتخاب اولین راهکار</button>
          </div>
        )}
      </div>
      <p className={styles.note} id="compare-table-note">
        {ids.length === 1 ? "برای مقایسه، یک راهکار دیگر اضافه کنید. " : ""}
        جزئیات اجرا و اتصال سامانه‌ها با بررسی فرایندها و محدوده پروژه مشخص می‌شود.
      </p>
      <aside className={styles.help} aria-labelledby="compare-help-title">
        <h2 id="compare-help-title">انتخاب نهایی را از نیاز سازمان شروع کنیم.</h2>
        <Link className={styles.primary} href="/contact">گفتگو درباره راهکار مناسب<ArrowUpLeft size={19} aria-hidden="true" /></Link>
      </aside>
      <ServicePicker open={pickerIndex !== null} selectedIds={ids} onSelect={chooseService} onClose={() => setPickerIndex(null)} />
    </section>
  );
}
