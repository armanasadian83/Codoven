"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpLeft, Menu, Search, X } from "lucide-react";
import Wordmark from "@/components/Wordmark";

const navigation = [
  { href: "/", label: "خانه" },
  { href: "/services", label: "خدمات" },
  { href: "/compare", label: "مقایسه" },
  { href: "/process", label: "مسیر همکاری" },
  { href: "/about", label: "درباره ما" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function closeMenu() {
    setOpen(false);
  }

  function isActive(href: string) {
    return (
      pathname === href || (href !== "/" && pathname.startsWith(`${href}/`))
    );
  }

  return (
    <>
      <a className="skip-link" href="#main">
        رفتن به محتوای اصلی
      </a>
      <header
        className="site-header"
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            setOpen(false);
            toggleRef.current?.focus();
          }
        }}
      >
        <div className="container header-inner">
          <Link
            href="/"
            className="brand-link"
            aria-label="کدوون، خانه"
            onClick={closeMenu}
          >
            <Wordmark />
          </Link>
          <form
            className="header-search"
            role="search"
            action="/#catalog"
            method="get"
            aria-label="جستجوی خدمات کدوون"
          >
            <input
              type="search"
              name="q"
              maxLength={200}
              placeholder="جستجو در خدمات"
              aria-label="جستجوی سراسری خدمات"
            />
            <button type="submit" aria-label="جستجوی خدمات">
              <Search size={18} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </form>
          <nav className="desktop-nav" aria-label="ناوبری اصلی">
            {navigation.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={isActive(href) ? "active" : undefined}
                aria-current={isActive(href) ? "page" : undefined}
                onClick={closeMenu}
              >
                {label}
              </Link>
            ))}
          </nav>
          <Link
            href="/contact"
            className="button button-outline header-cta"
            onClick={closeMenu}
          >
            شروع یک گفتگو
            <ArrowUpLeft size={21} aria-hidden="true" />
          </Link>
          <button
            ref={toggleRef}
            className="menu-toggle"
            type="button"
            aria-label={open ? "بستن منو" : "باز کردن منو"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open ? (
          <nav
            id="mobile-menu"
            className="mobile-nav"
            aria-label="ناوبری موبایل"
          >
            {navigation.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={isActive(href) ? "active" : undefined}
                aria-current={isActive(href) ? "page" : undefined}
                onClick={closeMenu}
              >
                {label}
                <ArrowUpLeft size={18} aria-hidden="true" />
              </Link>
            ))}
            <Link href="/contact" onClick={closeMenu}>
              شروع یک گفتگو
              <ArrowUpLeft size={18} aria-hidden="true" />
            </Link>
          </nav>
        ) : null}
      </header>
    </>
  );
}
