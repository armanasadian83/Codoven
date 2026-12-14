"use client";

import Link from "next/link";
import {
  ArrowUpLeft,
  Cpu,
  Globe,
  Laptop,
  Layers,
  Plus,
  Send,
  Smartphone,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  catalogServices,
  comparisonRows,
  type CatalogService,
  type ServiceId,
} from "@/lib/discovery";
import styles from "./ServiceComparison.module.css";

type ServiceComparisonProps = {
  serviceIds: ServiceId[];
  onChange: (ids: ServiceId[]) => void;
};

const icons: Record<CatalogService["icon"], LucideIcon> = {
  laptop: Laptop,
  send: Send,
  cpu: Cpu,
  phone: Smartphone,
  globe: Globe,
  layers: Layers,
  users: Users,
};
const positions = ["اول", "دوم", "سوم"];

export default function ServiceComparison({
  serviceIds,
  onChange,
}: ServiceComparisonProps) {
  const activeIds = [...new Set(serviceIds)]
    .filter((id) => catalogServices.some((service) => service.id === id))
    .slice(0, 3);

  // Keep the table useful if a caller temporarily supplies fewer than two IDs.
  for (const service of catalogServices) {
    if (activeIds.length >= 2) break;
    if (!activeIds.includes(service.id)) activeIds.push(service.id);
  }

  const slots = [0, 1, 2].map((index) =>
    catalogServices.find((service) => service.id === activeIds[index]),
  );

  function changeService(index: number, value: string) {
    if (!value) {
      if (activeIds.length > 2) {
        onChange(activeIds.filter((_, position) => position !== index));
      }
      return;
    }

    const service = catalogServices.find((item) => item.id === value);
    if (!service) return;
    if (activeIds.includes(service.id) && activeIds[index] !== service.id)
      return;

    const next = [...activeIds];
    next[index] = service.id;
    onChange(next);
  }

  return (
    <section
      id="compare"
      tabIndex={-1}
      className={`container ${styles.section}`}
      aria-labelledby="comparison-title"
    >
      <div className={styles.heading}>
        <h2 id="comparison-title">راهکارها را کنار هم ببینید</h2>
        <p>
          راهکارها را از نظر هماهنگی با فرایندهای سازمان و اتصال به سامانه‌های
          فعلی بسنجید.
        </p>
        <Link
          href={`/compare?services=${activeIds.join(",")}`}
          className={styles.workspaceLink}
        >
          مقایسه کامل راهکارها
          <ArrowUpLeft size={18} strokeWidth={1.7} aria-hidden="true" />
        </Link>
      </div>

      <p className={styles.scrollHint}>
        برای دیدن همه راهکارها، جدول را به چپ و راست بکشید.
      </p>

      <div className={styles.tableFrame}>
        <div
          className={styles.scrollRegion}
          role="region"
          aria-label="جدول مقایسه راهکارها"
          aria-describedby="comparison-note"
          tabIndex={0}
        >
          <table className={styles.table}>
            <caption className={styles.srOnly}>
              مقایسه ویژگی‌های راهکارهای کدوون؛ می‌توانید دو یا سه راهکار را
              انتخاب کنید.
            </caption>
            <colgroup>
              <col className={styles.labelColumn} />
              <col />
              <col />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th scope="col" className={styles.labelHeading}>
                  <span className={styles.srOnly}>ویژگی راهکار</span>
                </th>
                {slots.map((service, index) => {
                  const Icon = service ? icons[service.icon] : Plus;

                  return (
                    <th
                      key={index}
                      scope="col"
                      className={`${styles.serviceHeading} ${!service ? styles.emptyColumn : ""}`}
                    >
                      <span className={styles.iconTile} aria-hidden="true">
                        <Icon size={34} strokeWidth={1.7} />
                      </span>
                      <label
                        className={styles.srOnly}
                        htmlFor={`compare-service-${index}`}
                      >
                        راهکار {positions[index]} برای مقایسه
                      </label>
                      <select
                        id={`compare-service-${index}`}
                        className={styles.select}
                        value={service?.id ?? ""}
                        onChange={(event) =>
                          changeService(index, event.target.value)
                        }
                      >
                        <option
                          value=""
                          disabled={!service || activeIds.length <= 2}
                        >
                          {service ? "حذف این راهکار" : "افزودن راهکار"}
                        </option>
                        {catalogServices.map((choice) => (
                          <option
                            key={choice.id}
                            value={choice.id}
                            disabled={
                              activeIds.includes(choice.id) &&
                              service?.id !== choice.id
                            }
                          >
                            {choice.title}
                          </option>
                        ))}
                      </select>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map(({ key, label }) => (
                <tr key={key}>
                  <th scope="row" className={styles.rowLabel}>
                    {label}
                  </th>
                  {slots.map((service, index) => (
                    <td
                      key={index}
                      className={!service ? styles.emptyColumn : undefined}
                    >
                      {service ? (
                        service.comparison[key]
                      ) : (
                        <span aria-label="راهکاری انتخاب نشده است">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className={styles.labelFooter} />
                {slots.map((service, index) => (
                  <td
                    key={index}
                    className={!service ? styles.emptyColumn : undefined}
                  >
                    {service ? (
                      <Link
                        href={`/services/${service.id}`}
                        className={styles.serviceLink}
                      >
                        مشاهده سرویس
                        <span className={styles.srOnly}> {service.title}</span>
                      </Link>
                    ) : (
                      <span className={styles.emptyPrompt}>
                        یک راهکار انتخاب کنید
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      <p id="comparison-note" className={styles.note}>
        جزئیات اجرا و اتصال سامانه‌ها با بررسی فرایندها و محدوده پروژه مشخص
        می‌شود.
      </p>
    </section>
  );
}
