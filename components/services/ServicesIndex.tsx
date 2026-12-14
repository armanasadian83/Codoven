import Link from "next/link";
import {
  ArrowUpLeft,
  Cpu,
  Globe,
  Laptop,
  Layers,
  Send,
  Smartphone,
  Users,
  type LucideIcon,
} from "lucide-react";
import { catalogServices, type ServiceId } from "@/lib/discovery";
import styles from "./ServicesIndex.module.css";

const icons: Record<(typeof catalogServices)[number]["icon"], LucideIcon> = {
  laptop: Laptop,
  send: Send,
  cpu: Cpu,
  phone: Smartphone,
  globe: Globe,
  layers: Layers,
  users: Users,
};

const taglines: Record<ServiceId, string> = {
  website: "حضور دیجیتال، متصل به جریان کار",
  telegram: "یک مسیر کوتاه‌تر برای کارهای روزمره",
  ai: "هوشمندی در جریان واقعی کار",
  mobile: "سرویس‌های سازمان، همیشه در دسترس",
  wordpress: "شروعی منعطف، با مدیریتی ساده",
  cms: "محتوا و تیم‌ها، در یک مسیر منظم",
  crm: "رابطه‌ای منظم‌تر با مشتریان",
};

export default function ServicesIndex() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="services-title">
        <div className={`container ${styles.heroInner}`}>
          <h1 id="services-title">
            راهکارهای دیجیتال،
            <span>متناسب با ساختار شما.</span>
          </h1>
          <div className={styles.heroCopy}>
            <p>
              از وب‌سایت تا اتوماسیون؛ ابزارهایی که فرایندها، اطلاعات و تیم‌های
              سازمان شما را به هم پیوند می‌دهند.
            </p>
            <Link href="/contact" className={styles.contactLink}>
              گفتگو درباره نیاز سازمان
              <ArrowUpLeft size={20} strokeWidth={1.7} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section
        className={`container ${styles.collection}`}
        aria-labelledby="service-collection-title"
      >
        <div className={styles.collectionHeading}>
          <h2 id="service-collection-title">هر نیاز، یک راهکار مشخص.</h2>
          <p>
            {new Intl.NumberFormat("fa-IR").format(catalogServices.length)} سرویس
            تخصصی
          </p>
        </div>
        <ol className={styles.serviceList}>
          {catalogServices.map((service) => {
            const Icon = icons[service.icon];
            return (
              <li key={service.id}>
                <article
                  id={`service-${service.id}`}
                  className={styles.serviceRow}
                  aria-labelledby={`index-${service.id}-title`}
                >
                  <div className={styles.identity}>
                    <span className={styles.number} aria-hidden="true">
                      {service.number}
                    </span>
                    <span className={styles.icon}>
                      <Icon size={29} strokeWidth={1.55} aria-hidden="true" />
                    </span>
                    <div className={styles.serviceHeading}>
                      <h3 id={`index-${service.id}-title`}>{service.title}</h3>
                      <p>{taglines[service.id]}</p>
                    </div>
                  </div>
                  <div className={styles.description}>
                    <p>{service.summary}</p>
                    <ul className={styles.features} aria-label={`قابلیت‌های ${service.title}`}>
                      {service.features.map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href={`/services/${service.id}`}
                    className={styles.serviceLink}
                    aria-label={`مشاهده سرویس ${service.title}`}
                  >
                    مشاهده سرویس
                    <ArrowUpLeft size={18} strokeWidth={1.7} aria-hidden="true" />
                  </Link>
                </article>
              </li>
            );
          })}
        </ol>

        <aside className={styles.closing} aria-labelledby="services-help-title">
          <div>
            <h2 id="services-help-title">نمی‌دانید از کدام راهکار شروع کنید؟</h2>
            <p>
              از نیاز و شیوه کار سازمانتان بگویید؛ نقطه شروع را با هم مشخص
              می‌کنیم.
            </p>
          </div>
          <Link href="/contact" className={styles.primaryLink}>
            شروع یک گفتگو
            <ArrowUpLeft size={21} strokeWidth={1.7} aria-hidden="true" />
          </Link>
        </aside>
      </section>
    </>
  );
}
