"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpLeft,
  BriefcaseBusiness,
  Building2,
  Check,
  Cpu,
  Globe,
  Laptop,
  Layers,
  SearchX,
  Send,
  Smartphone,
  Store,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  catalogServices,
  categories,
  searchServices,
  type ServiceId,
} from "@/lib/discovery";
import HeroSearch from "./HeroSearch";
import HeroCode from "./HeroCode";
import ServiceComparison from "./ServiceComparison";
import RecommendationDialog from "./RecommendationDialog";
import SelectionGuide from "./SelectionGuide";
import styles from "./Discovery.module.css";

const icons: Record<(typeof catalogServices)[number]["icon"], LucideIcon> = {
  laptop: Laptop,
  send: Send,
  cpu: Cpu,
  phone: Smartphone,
  globe: Globe,
  layers: Layers,
  users: Users,
};
const audienceLinks = [
  { title: "برای سازمان‌ها", category: "business", Icon: Building2 },
  { title: "برای فروشگاه‌ها", category: "web", Icon: Store },
  { title: "برای شرکت‌ها", category: "all", Icon: BriefcaseBusiness },
];
const number = new Intl.NumberFormat("fa-IR");
const principles = [
  {
    title: "فرایندهای قابل پیگیری",
    description:
      "طراحی مسیری روشن برای ثبت، ارجاع و پیگیری کارها، متناسب با فرایندهای شما.",
  },
  {
    title: "اطلاعات به‌هم‌پیوسته",
    description:
      "اتصال وب‌سایت و ابزارهای سازمان، برای دسترسی منظم به اطلاعات موردنیاز هر تیم.",
  },
  {
    title: "تیم‌های هماهنگ",
    description:
      "تعریف نقش‌ها و دسترسی‌ها در سامانه، برای همکاری روشن‌تر میان واحدهای سازمان.",
  },
];

function showSection(id: string) {
  const element = document.getElementById(id);
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({
    block: "start",
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
  });
}

function syncSearchURL(term: string) {
  const url = new URL(window.location.href);
  if (term) url.searchParams.set("q", term);
  else url.searchParams.delete("q");
  url.hash = "catalog";
  window.history.replaceState(null, "", url.pathname + url.search + url.hash);
}

export default function HomeDiscovery({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const [draft, setDraft] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialQuery ? "all" : "business");
  const [selected, setSelected] = useState<ServiceId[]>([]);
  const [comparison, setComparison] = useState<ServiceId[]>([
    "website",
    "cms",
    "crm",
  ]);
  const [recommendations, setRecommendations] = useState<ServiceId[] | null>(
    null,
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const activeCategory =
    categories.find(({ id }) => id === category) ?? categories[0];
  const visible = searchServices(query).filter(
    ({ id }) =>
      activeCategory.ids.includes(id) &&
      (!recommendations || recommendations.includes(id)),
  );
  if (recommendations) {
    visible.sort(
      (a, b) => recommendations.indexOf(a.id) - recommendations.indexOf(b.id),
    );
  }
  const canReset = Boolean(query || recommendations || category !== "all");

  function search(term: string) {
    const trimmed = term.trim();
    setDraft(trimmed);
    setQuery(trimmed);
    setCategory("all");
    setRecommendations(null);
    syncSearchURL(trimmed);
    showSection("catalog");
  }
  function changeCategory(id: string) {
    setCategory(id);
    setRecommendations(null);
  }
  function clearFilters() {
    setDraft("");
    setQuery("");
    setCategory("all");
    setRecommendations(null);
    syncSearchURL("");
  }
  function toggle(id: ServiceId) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : previous.length < 3
          ? [...previous, id]
          : previous,
    );
  }

  return (
    <div className={styles.home}>
      <section className={styles.heroSection} aria-labelledby="discovery-title">
        <div className={styles.waves} aria-hidden="true">
          <div className={`${styles.wave} ${styles.waveRear}`} />
          <div className={`${styles.wave} ${styles.waveMiddle}`} />
          <div className={`${styles.wave} ${styles.waveFront}`} />
        </div>
        <div className={styles.hero}>
          <div className={styles.heroContent}>
            <HeroCode />
            <div className={styles.heroCopy}>
              <h1 id="discovery-title">فناوری برای نظم و رشد سازمان شما</h1>
              <p>
                وب‌سایت و اتوماسیون را متناسب با فرایندهای کسب‌وکارتان طراحی
                می‌کنیم تا کارها روان‌تر پیش بروند، اطلاعات یکپارچه شوند و
                تیم‌ها هماهنگ‌تر کار کنند.
              </p>
              <HeroSearch value={draft} onChange={setDraft} onSearch={search} />
            </div>
          </div>
        </div>
        <div
          className={styles.audiences}
          aria-label="راهکار متناسب با کسب‌وکار شما"
        >
          {audienceLinks.map(({ title, category: id, Icon }) => (
            <button
              type="button"
              key={title}
              onClick={() => {
                setCategory(id);
                setQuery("");
                setDraft("");
                setRecommendations(null);
                syncSearchURL("");
                showSection("catalog");
              }}
            >
              <Icon size={28} strokeWidth={1.7} aria-hidden="true" />
              <span>{title}</span>
            </button>
          ))}
        </div>
      </section>

      <section
        className={`${styles.purpose} container`}
        aria-labelledby="purpose-title"
      >
        <div className={styles.purposeIntro}>
          <div>
            <p className={styles.eyebrow}>نگاه کدوون</p>
            <h2 id="purpose-title">تخصص ما، سامان دادن به جریان کار شماست.</h2>
          </div>
          <p className={styles.purposeDescription}>
            ابتدا شیوه کار سازمان را می‌شناسیم؛ سپس وب‌سایت، اتوماسیون و
            سامانه‌ها را به هم پیوند می‌دهیم تا درخواست‌ها، اطلاعات و مسئولیت‌ها
            در مسیری روشن و قابل پیگیری قرار بگیرند.
          </p>
        </div>
        <ul className={styles.principles}>
          {principles.map(({ title, description }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="catalog"
        tabIndex={-1}
        className={`${styles.catalog} container`}
        aria-labelledby="catalog-title"
      >
        <h2 id="catalog-title" className={styles.sectionTitle}>
          راهکارهای متناسب با ساختار شما
        </h2>
        <div className={styles.categories} aria-label="دسته‌بندی سرویس‌ها">
          {categories.map(({ id, label }) => (
            <button
              type="button"
              key={id}
              aria-pressed={category === id}
              onClick={() => changeCategory(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.resultsToolbar}>
          <p role="status" aria-live="polite" aria-atomic="true">
            {recommendations
              ? `${number.format(visible.length)} پیشنهاد برای شما`
              : `${number.format(visible.length)} راهکار`}
            {query ? <span> برای «{query}»</span> : null}
          </p>
          <button type="button" disabled={!canReset} onClick={clearFilters}>
            پاک کردن فیلترها
          </button>
        </div>
        {visible.length ? (
          <div className={styles.cards}>
            {visible.map((service) => {
              const Icon = icons[service.icon];
              return (
                <article
                  className={styles.card}
                  key={service.id}
                  data-selected={selected.includes(service.id)}
                >
                  <div className={styles.cardHeading}>
                    <span className={styles.serviceIcon}>
                      <Icon size={29} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>{service.title}</h3>
                      <p>
                        پلتفرم: <bdi>{service.platform}</bdi>
                      </p>
                    </div>
                  </div>
                  <p className={styles.summary}>{service.summary}</p>
                  <ul className={styles.features}>
                    {service.features.map((feature) => (
                      <li key={feature}>
                        <Check size={17} strokeWidth={2} aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <div className={styles.cardActions}>
                    <Link
                      href={`/services/${service.id}`}
                      className={styles.profileLink}
                    >
                      مشاهده سرویس
                    </Link>
                    <label className={styles.compareChoice}>
                      <input
                        type="checkbox"
                        checked={selected.includes(service.id)}
                        disabled={
                          selected.length >= 3 && !selected.includes(service.id)
                        }
                        onChange={() => toggle(service.id)}
                        aria-label={`افزودن ${service.title} به مقایسه`}
                      />
                      <span>افزودن به مقایسه</span>
                    </label>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <SearchX size={35} strokeWidth={1.5} aria-hidden="true" />
            <h3>راهکاری با این جستجو پیدا نشد.</h3>
            <p>عبارت دیگری را امتحان کنید یا همه سرویس‌های کدوون را ببینید.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={clearFilters}
            >
              نمایش همه سرویس‌ها
            </button>
          </div>
        )}
        <aside
          className={`${styles.advisor} facet-surface`}
          aria-labelledby="advisor-title"
        >
          <div>
            <h3 id="advisor-title">از نیاز سازمانتان شروع کنیم.</h3>
            <p>
              با پاسخ به سه سؤال، نقطه شروع راهکاری متناسب با هدف و شیوه کارتان
              را پیدا کنید.
            </p>
          </div>
          <div className={styles.advisorAction}>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setGuideOpen(true)}
            >
              پیشنهاد راهکار
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <span>۳ سؤال کوتاه، یک مسیر روشن</span>
          </div>
        </aside>
      </section>

      <ServiceComparison
        serviceIds={comparison}
        onChange={(ids) => {
          setComparison(ids);
          if (selected.length) setSelected(ids);
        }}
      />
      <SelectionGuide />

      <section
        className={`${styles.closing} container`}
        aria-labelledby="closing-title"
      >
        <div>
          <h2 id="closing-title">
            ساختار فردای سازمانتان، از این گفتگو آغاز می‌شود.
          </h2>
          <p>
            از فرایندها، چالش‌ها و برنامه توسعه شرکتتان بگویید؛ زیرساخت مناسب را
            با شناخت شیوه کار شما طراحی می‌کنیم.
          </p>
        </div>
        <Link href="/contact" className="button button-primary">
          گفتگو درباره نیاز سازمان
          <ArrowUpLeft size={21} aria-hidden="true" />
        </Link>
      </section>

      {selected.length ? (
        <aside
          className={`${styles.dock} comparison-dock`}
          aria-label="راهکارهای انتخاب‌شده برای مقایسه"
        >
          <div className={styles.dockInfo}>
            <strong role="status">
              {number.format(selected.length)} راهکار انتخاب شده
            </strong>
            <small>حداکثر ۳ راهکار را مقایسه کنید.</small>
          </div>
          <div className={styles.selectedItems}>
            {selected.map((id) => (
              <button
                type="button"
                key={id}
                onClick={() => toggle(id)}
                aria-label={`حذف ${catalogServices.find((service) => service.id === id)?.title} از مقایسه`}
              >
                <span>
                  {catalogServices.find((service) => service.id === id)?.title}
                </span>
                <X size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
          <button
            type="button"
            className={styles.clearSelection}
            onClick={() => {
              setSelected([]);
              showSection("catalog");
            }}
          >
            پاک کردن
          </button>
          {selected.length >= 2 ? (
            <Link
              href={`/compare?services=${selected.join(",")}`}
              className={styles.compareSubmit}
            >
              مقایسه انتخاب‌ها
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
          ) : (
            <button type="button" className={styles.compareSubmit} disabled>
              مقایسه انتخاب‌ها
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
          )}
        </aside>
      ) : null}
      <RecommendationDialog
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onApply={(ids) => {
          setRecommendations(ids);
          setDraft("");
          setQuery("");
          setCategory("all");
          setGuideOpen(false);
          syncSearchURL("");
          showSection("catalog");
        }}
      />
    </div>
  );
}
