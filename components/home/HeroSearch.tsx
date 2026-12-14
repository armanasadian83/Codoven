"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpLeft, Search } from "lucide-react";
import { searchServices } from "@/lib/discovery";
import styles from "./Discovery.module.css";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSearch: (value: string) => void;
};

export default function HeroSearch({ value, onChange, onSearch }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const matches = searchServices(value).slice(0, 5);
  const expanded = open && value.trim().length > 0 && matches.length > 0;

  function choose(term: string) {
    onChange(term);
    setOpen(false);
    setActive(-1);
    onSearch(term);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    choose(value);
  }

  return (
    <div className={styles.searchArea}>
      <form
        className={styles.searchForm}
        role="search"
        aria-label="پیدا کردن راهکار"
        onSubmit={submit}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setOpen(false);
        }}
      >
        <Search
          className={styles.searchIcon}
          size={25}
          strokeWidth={1.7}
          aria-hidden="true"
        />
        <label className="sr-only" htmlFor="service-search">
          به چه راهکاری نیاز دارید؟
        </label>
        <input
          id="service-search"
          type="search"
          name="q"
          maxLength={200}
          value={value}
          placeholder="به چه راهکاری نیاز دارید؟"
          autoComplete="off"
          role="combobox"
          aria-expanded={expanded}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-activedescendant={
            expanded && active >= 0
              ? `${listId}-${matches[active]?.id}`
              : undefined
          }
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              setActive(-1);
            }
            if (event.key === "ArrowDown" && matches.length) {
              event.preventDefault();
              setOpen(true);
              setActive((previous) => (previous + 1) % matches.length);
            }
            if (event.key === "ArrowUp" && matches.length) {
              event.preventDefault();
              setOpen(true);
              setActive(
                (previous) => (previous - 1 + matches.length) % matches.length,
              );
            }
            if (event.key === "Enter" && expanded && active >= 0) {
              event.preventDefault();
              choose(matches[active].title);
            }
          }}
        />
        <button type="submit" className={styles.searchSubmit}>
          جستجو
        </button>
        {expanded ? (
          <ul
            id={listId}
            className={styles.suggestions}
            role="listbox"
            aria-label="پیشنهادهای جستجو"
          >
            {matches.map((service, index) => (
              <li
                id={`${listId}-${service.id}`}
                key={service.id}
                role="option"
                aria-selected={active === index}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(service.title)}
                >
                  <span>{service.title}</span>
                  <ArrowUpLeft size={17} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </form>
      <div className={styles.heroActions} aria-label="شروع همکاری و مشاهده سرویس‌ها">
        <Link href="/contact" className={styles.heroActionPrimary}>ثبت درخواست<ArrowUpLeft size={18} strokeWidth={1.7} aria-hidden="true" /></Link>
        <Link href="/services" className={styles.heroActionSecondary}>تمامی سرویس ها</Link>
      </div>
    </div>
  );
}
