"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Cpu,
  Globe,
  Laptop,
  Layers,
  Plus,
  Search,
  Send,
  Smartphone,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  categories,
  searchServices,
  type CatalogService,
  type ServiceId,
} from "@/lib/discovery";
import styles from "./ServicePicker.module.css";

type ServicePickerProps = {
  open: boolean;
  selectedIds: ServiceId[];
  onSelect: (id: ServiceId) => void;
  onClose: () => void;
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

const pickerCategories = [
  { id: "all", label: "همه سرویس‌ها" },
  { id: "web", label: "وب و فروشگاه" },
  { id: "automation", label: "اتوماسیون" },
  { id: "business", label: "سازمانی" },
  { id: "mobile", label: "موبایل" },
];

export default function ServicePicker({
  open,
  selectedIds,
  onSelect,
  onClose,
}: ServicePickerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const categoryIds = categories.find((item) => item.id === category)?.ids;
  const visible = searchServices(query).filter(
    (service) => !categoryIds || categoryIds.includes(service.id),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    setQuery("");
    setCategory("all");
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    searchRef.current?.focus({ preventScroll: true });

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [open]);

  function clearSearch() {
    setQuery("");
    setCategory("all");
    searchRef.current?.focus();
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
        <div className={styles.header}>
          <button
            type="button"
            className={styles.close}
            aria-label="بستن انتخاب راهکار"
            onClick={onClose}
          >
            <X size={21} strokeWidth={1.7} aria-hidden="true" />
          </button>
          <h2 id={`${id}-title`}>انتخاب راهکار برای مقایسه</h2>
          <p id={`${id}-intro`}>تا سه راهکار را کنار هم بررسی کنید.</p>
          <div className={styles.search}>
            <label htmlFor={`${id}-search`} className="sr-only">
              جستجو در راهکارها
            </label>
            <Search size={21} strokeWidth={1.7} aria-hidden="true" />
            <input
              ref={searchRef}
              id={`${id}-search`}
              type="search"
              autoComplete="off"
              maxLength={200}
              placeholder="جستجو در راهکارها…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className={styles.categories} role="group" aria-label="دسته‌بندی راهکارها">
            {pickerCategories.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {new Intl.NumberFormat("fa-IR").format(visible.length)} راهکار پیدا شد.
        </p>

        <div className={styles.results}>
          {visible.length ? (
            <ul className={styles.choices}>
              {visible.map((service) => {
                const Icon = icons[service.icon];
                const selected = selectedIds.includes(service.id);
                return (
                  <li key={service.id}>
                    <button
                      type="button"
                      className={styles.choice}
                      disabled={selected}
                      aria-label={
                        selected
                          ? `${service.title}، انتخاب شده`
                          : `افزودن ${service.title} به مقایسه`
                      }
                      onClick={() => onSelect(service.id)}
                    >
                      <span className={styles.icon}>
                        <Icon size={25} strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span className={styles.serviceText}>
                        <strong>{service.title}</strong>
                        <span>{service.platform}</span>
                      </span>
                      <span className={styles.action}>
                        {selected ? (
                          <Check size={16} strokeWidth={1.8} aria-hidden="true" />
                        ) : (
                          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
                        )}
                        <span className={styles.actionText}>
                          {selected ? "انتخاب شده" : "افزودن به مقایسه"}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={styles.empty}>
              <Search size={28} strokeWidth={1.5} aria-hidden="true" />
              <h3>راهکاری پیدا نشد.</h3>
              <p>عبارت دیگری بنویسید یا فیلترها را پاک کنید.</p>
              <button type="button" onClick={clearSearch}>پاک کردن جستجو و فیلترها</button>
            </div>
          )}
        </div>

        <p className={styles.footer}>
          برای دیدن جزئیات هر راهکار، <Link href="/services" onClick={onClose}>صفحه سرویس‌ها</Link> را ببینید.
        </p>
      </div>
    </dialog>
  );
}
