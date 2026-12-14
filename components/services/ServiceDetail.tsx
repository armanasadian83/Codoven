import Link from "next/link";
import {
  ArrowLeft,
  ChartNoAxesColumn,
  Check,
  ChevronLeft,
  CircleCheck,
  Code2,
  Cpu,
  FileText,
  Globe,
  HelpCircle,
  Laptop,
  Layers,
  PencilRuler,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { catalogServices, type CatalogService } from "@/lib/discovery";
import type { ServicePageContent } from "@/lib/service-page-types";
import ServiceChecklist from "./ServiceChecklist";
import styles from "./ServiceDetail.module.css";

const icons: Record<CatalogService["icon"], LucideIcon> = {
  laptop: Laptop,
  send: Send,
  cpu: Cpu,
  phone: Smartphone,
  globe: Globe,
  layers: Layers,
  users: Users,
};
const flowIcons = [FileText, UserRound, RefreshCw, ChartNoAxesColumn];
const number = new Intl.NumberFormat("fa-IR");
function integrationIcon(label: string): LucideIcon {
  if (/هویت|احراز|دسترسی|نقش|کاربران/.test(label)) return ShieldCheck;
  if (/مشتری|فروش|سفارش/.test(label)) return Users;
  if (/محتوا|اسناد|فایل|دانش/.test(label)) return FileText;
  if (/پیام|اعلان|ارتباط|اطلاع/.test(label)) return Send;
  if (/اپلیکیشن|موبایل/.test(label)) return Smartphone;
  if (/وب‌سایت|پرتال/.test(label)) return Globe;
  return Layers;
}
const execution = [
  {
    title: "شناخت و تحلیل",
    text: "فرایندها، نقش‌ها، داده‌ها و محدودیت‌های سازمان را بررسی و محدوده پروژه را مشخص می‌کنیم.",
    Icon: Search,
  },
  {
    title: "طراحی مسیر",
    text: "مسیرهای کاربری، ساختار اطلاعات و نقاط اتصال را پیش از توسعه با تیم شما مرور می‌کنیم.",
    Icon: PencilRuler,
  },
  {
    title: "توسعه و اتصال",
    text: "راهکار را در محدوده توافق‌شده پیاده می‌کنیم و اتصال‌های موردنیاز را مرحله‌به‌مرحله می‌سازیم.",
    Icon: Code2,
  },
  {
    title: "آزمایش و تحویل",
    text: "سناریوهای واقعی را آزمایش می‌کنیم و راهبری، مسئولیت‌ها و مسیر توسعه بعدی را روشن می‌سازیم.",
    Icon: CircleCheck,
  },
];

export default function ServiceDetail({ service, content }: {
  service: CatalogService;
  content: ServicePageContent;
}) {
  const related = content.related.map((id) => catalogServices.find((item) => item.id === id)).filter((item): item is CatalogService => Boolean(item));

  return (
    <article className={styles.page}>
      <div className={styles.heroBand}>
        <div className="container">
          <nav className={styles.breadcrumbs} aria-label="مسیر صفحه">
            <ol>
              <li><Link href="/">خانه</Link><ChevronLeft size={14} aria-hidden="true" /></li>
              <li><Link href="/#catalog">سرویس‌های کدوون</Link><ChevronLeft size={14} aria-hidden="true" /></li>
              <li aria-current="page">{service.title}</li>
            </ol>
          </nav>
          <div className={styles.hero}>
            <div className={styles.heroCopy}>
              <h1>{service.title}</h1>
              <p className={styles.tagline}>{content.heroTitle}</p>
              <p className={styles.intro}>{content.intro}</p>
              <div className={styles.heroActions}>
                <a href="#start" className="button button-primary">بررسی نیازهای سازمان<ArrowLeft size={19} aria-hidden="true" /></a>
                <a href="#use-cases" className="button button-outline">دیدن کاربردها</a>
              </div>
            </div>
            <section className={styles.flowPanel} aria-labelledby="service-flow-title">
              <h2 id="service-flow-title">یک مسیر متصل، از نیاز تا نتیجه</h2>
              <ol className={styles.flowList}>
                {content.workflow.map((step, index) => {
                  const Icon = flowIcons[index % flowIcons.length];
                  return (
                    <li key={step.title} className={styles.flowStep}>
                      <span className={styles.flowIcon}><Icon size={25} strokeWidth={1.6} aria-hidden="true" /></span>
                      <div><h3><span>{number.format(index + 1)}.</span> {step.title}</h3><p>{step.description}</p></div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </div>
      </div>

      <nav className={styles.sectionNav} aria-label="بخش‌های این سرویس">
        <div className={`container ${styles.sectionNavInner}`}>
          <a href="#use-cases">کاربردها</a>
          <a href="#capabilities">دامنه راهکار</a>
          <a href="#delivery">مسیر اجرا</a>
          <a href="#questions">پرسش‌های متداول</a>
        </div>
      </nav>

      <section id="use-cases" className={`container ${styles.useCases} ${styles.anchor}`} aria-labelledby="use-cases-title">
        <div className={styles.sectionIntro}>
          <h2 id="use-cases-title">متناسب با ساختار واقعی سازمان شما</h2>
          <p>{content.positioning}</p>
          <dl className={styles.context}>
            <div><dt>مناسب برای</dt><dd>{content.audience}</dd></div>
            <div><dt>خروجی اصلی</dt><dd>{content.outcome}</dd></div>
          </dl>
        </div>
        <ol className={styles.caseList}>
          {content.useCases.map((item, index) => (
            <li key={item.title}><span className={styles.caseNumber}>{number.format(index + 1)}</span><div><h3>{item.title}</h3><p>{item.description}</p></div></li>
          ))}
        </ol>
      </section>

      <section id="capabilities" className={`container ${styles.capabilities} ${styles.anchor}`} aria-labelledby="capabilities-title">
        <h2 id="capabilities-title">دامنه راهکار، با نیاز شما شکل می‌گیرد.</h2>
        <div className={styles.capabilityGrid}>
          {content.capabilities.map((item) => (
            <div className={styles.capability} key={item.title}><span className={styles.checkIcon}><Check size={19} aria-hidden="true" /></span><div><h3>{item.title}</h3><p>{item.description}</p></div></div>
          ))}
        </div>
      </section>

      <section id="delivery" className={`${styles.deliveryBand} ${styles.anchor}`} aria-labelledby="delivery-title">
        <div className="container">
          <h2 id="delivery-title">از شناخت فرایند تا استقرار</h2>
          <ol className={styles.executionSteps}>
            {execution.map(({ title, text, Icon }, index) => (
              <li key={title}><span className={styles.executionNumber}>{number.format(index + 1)}</span><Icon size={28} strokeWidth={1.6} aria-hidden="true" /><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`container ${styles.outputs}`} aria-labelledby="outputs-title">
        <div>
          <h2 id="outputs-title">خروجی‌های روشن برای تیم شما</h2>
          <ul className={styles.deliverables}>
            {content.deliverables.map((item) => <li key={item}><span className={styles.checkIcon}><Check size={19} aria-hidden="true" /></span><span>{item}</span></li>)}
          </ul>
        </div>
        <aside className={styles.integrationPanel} aria-labelledby="integrations-title">
          <h3 id="integrations-title">در کنار سامانه‌های فعلی شما</h3>
          <p>امکان و شیوه اتصال، با بررسی دسترسی‌ها، ساختار داده و امکانات سامانه‌های موجود در مرحله شناخت مشخص می‌شود.</p>
          <ul>{content.integrations.map((item) => {
            const Icon = integrationIcon(item);
            return <li key={item}><Icon size={23} strokeWidth={1.6} aria-hidden="true" /><span>{item}</span></li>;
          })}</ul>
        </aside>
      </section>

      <section id="questions" className={`container ${styles.faqSection} ${styles.anchor}`} aria-labelledby="questions-title">
        <div className={styles.sectionIntro}>
          <HelpCircle size={36} strokeWidth={1.6} className={styles.sectionIcon} aria-hidden="true" />
          <h2 id="questions-title">پیش از شروع، پاسخ چند سؤال</h2>
          <p>برای سنجیدن تناسب این سرویس با سازمانتان، از این پرسش‌ها شروع کنید. جزئیات راهکار در مرحله شناخت و تعیین محدوده روشن می‌شود.</p>
        </div>
        <div className={styles.faqList}>
          {content.faqs.map((item, index) => (
            <details key={item.question} open={index === 0} name={`service-faq-${service.id}`}>
              <summary>{item.question}<Plus size={19} aria-hidden="true" /></summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="start" className={`${styles.startBand} ${styles.anchor}`} aria-labelledby="start-title">
        <div className={`container ${styles.startInner}`}>
          <div><h2 id="start-title">نقطه شروع، شناخت نیاز سازمان شماست.</h2><p>چک‌لیست این سرویس را دریافت کنید و فرایندها، اطلاعات و اولویت‌های تیم را برای جلسه بررسی نیازها آماده کنید.</p></div>
          <ServiceChecklist serviceId={service.id} serviceTitle={service.title} questions={content.discovery} deliverables={content.deliverables} />
        </div>
      </section>

      <section className={`container ${styles.related}`} aria-labelledby="related-title">
        <div className={styles.relatedHeading}><Layers size={30} strokeWidth={1.6} aria-hidden="true" /><h2 id="related-title">راهکارهای مکمل</h2></div>
        <p>برای پیوند بخش‌های مختلف ساختار دیجیتال سازمان، این راهکارها را هم بررسی کنید.</p>
        <div className={styles.relatedList}>
          {related.map((item) => {
            const Icon = icons[item.icon];
            return <Link key={item.id} href={`/services/${item.id}`}><Icon size={30} strokeWidth={1.6} aria-hidden="true" /><div><h3>{item.title}</h3><p>{item.summary}</p></div><ArrowLeft size={22} aria-hidden="true" /></Link>;
          })}
        </div>
        <Link href="/#catalog" className={styles.backToCatalog}>بازگشت به همه راهکارها<ArrowLeft size={17} aria-hidden="true" /></Link>
      </section>
    </article>
  );
}
