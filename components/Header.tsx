"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpLeft, ChevronLeft, Columns2, House, Info, LayoutGrid, Menu, Search, Workflow, X,
} from "lucide-react";
import Wordmark from "@/components/Wordmark";

const navigation = [
  { href: "/", label: "خانه", Icon: House },
  { href: "/services", label: "سرویس‌ها", Icon: LayoutGrid },
  { href: "/compare", label: "مقایسه", Icon: Columns2 },
  { href: "/process", label: "مسیر همکاری", Icon: Workflow },
  { href: "/about", label: "درباره ما", Icon: Info },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    drawer.current?.close();
  }, [pathname]);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 960px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (!event.matches) drawer.current?.close();
    };
    mobile.addEventListener("change", closeOnDesktop);
    return () => mobile.removeEventListener("change", closeOnDesktop);
  }, []);

  function closeMenu() {
    drawer.current?.close();
  }

  function openMenu() {
    if (!drawer.current || drawer.current.open) return;
    drawer.current.showModal();
    setOpen(true);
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
      <header className="site-header">
        <div className="container header-inner">
          <Link
            href="/"
            className="brand-link"
            aria-label="کدوون، خانه"
          >
            <Wordmark />
          </Link>
          <form
            className="header-search"
            role="search"
            action="/#catalog"
            method="get"
            aria-label="جستجوی سرویس‌های کدوون"
          >
            <input
              type="search"
              name="q"
              maxLength={200}
              placeholder="جستجو در سرویس‌ها"
              aria-label="جستجوی سراسری سرویس‌ها"
            />
            <button type="submit" aria-label="جستجوی سرویس‌ها">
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
              >
                {label}
              </Link>
            ))}
          </nav>
          <Link
            href="/contact"
            className="button button-outline header-cta"
          >
            شروع یک گفتگو
            <ArrowUpLeft size={21} aria-hidden="true" />
          </Link>
          <button
            className="menu-toggle"
            type="button"
            aria-label="باز کردن منو"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-haspopup="dialog"
            onClick={openMenu}
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
      </header>
      <dialog
        ref={drawer}
        id="mobile-menu"
        className="mobile-drawer"
        aria-label="منوی کدوون"
        onClose={(event) => setOpen(event.currentTarget.open)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
      >
        <div className="mobile-drawer-panel">
          <div className="mobile-drawer-header">
            <Wordmark />
            <button type="button" className="mobile-drawer-close" aria-label="بستن منو" onClick={closeMenu}>
              <X size={21} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
          <nav className="mobile-nav" aria-label="ناوبری موبایل">
            {navigation.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className={isActive(href) ? "active" : undefined}
                aria-current={isActive(href) ? "page" : undefined}
                onClick={closeMenu}
              >
                <span className="mobile-nav-icon"><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span>
                <span>{label}</span>
                <ChevronLeft size={16} aria-hidden="true" />
              </Link>
            ))}
          </nav>
          <div className="mobile-drawer-actions">
            <Link href="/contact" className="button mobile-drawer-cta" aria-current={isActive("/contact") ? "page" : undefined} onClick={closeMenu}>
              شروع یک گفتگو
              <ArrowUpLeft size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
