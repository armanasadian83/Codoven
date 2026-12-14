import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpLeft, Layers, ScanSearch, Workflow } from "lucide-react";
import AboutContact from "@/components/about/AboutContact";
import { aboutPrinciples, aboutStory } from "@/lib/about";
import styles from "./AboutPage.module.css";

export const metadata: Metadata = {
  title: "درباره ما | کدوون",
  description:
    "با نگاه کدوون آشنا شوید؛ طراحی وب‌سایت، اتوماسیون و راهکارهای نرم‌افزاری برای فرایندهای روشن‌تر، اطلاعات به‌هم‌پیوسته و تیم‌های هماهنگ در سازمان‌ها و شرکت‌ها.",
};

export default function AboutPage() {
  const principleIcons = [ScanSearch, Workflow, Layers];

  return (
    <article className={styles.page}>
      <header className={`container ${styles.hero}`}>
        <div className={styles.heroCopy}>
          <h1>فناوری را به ساختار<span>سازمان شما پیوند می‌دهیم.</span></h1>
          <p>
            در کدوون، وب‌سایت و نرم‌افزار را در امتداد شیوه کار سازمان طراحی
            می‌کنیم؛ برای فرایندهای روشن‌تر، اطلاعات به‌هم‌پیوسته و تیم‌های
            هماهنگ‌تر.
          </p>
          <div className={styles.heroActions}>
            <Link href="/services" className={styles.primary}>
              آشنایی با سرویس‌ها<ArrowUpLeft size={20} strokeWidth={1.7} aria-hidden="true" />
            </Link>
            <Link href="/process" className={styles.processLink}>مسیر همکاری با کدوون</Link>
          </div>
        </div>
        <div className={styles.identity}>
          <div className={styles.identityBrand}>
            <Image
              src="/brand/codoven-icon.svg"
              width={1532}
              height={1124}
              sizes="240px"
              unoptimized
              alt="نشان کدوون"
              className={styles.brandIcon}
            />
            <span className={styles.brandName} dir="ltr" lang="en">codoven</span>
          </div>
          <ul className={styles.identityWords} aria-label="نگاه کدوون به سازمان">
            <li>فرایندها</li><li>اطلاعات</li><li>تیم‌ها</li>
          </ul>
        </div>
      </header>

      <section className={styles.storyBand} aria-labelledby="about-story-title">
        <div className="container">
          <div className={styles.story}>
            <h2 id="about-story-title">وب‌سایت، بخشی از یک<span>ساختار بزرگ‌تر است.</span></h2>
            <div className={styles.storyCopy}>
              {aboutStory.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </div>
          <ul className={styles.principles} aria-label="اصول کار کدوون">
            {aboutPrinciples.map((principle, index) => {
              const Icon = principleIcons[index];
              return (
                <li key={principle.id}>
                  <Icon size={34} strokeWidth={1.5} className={styles.principleIcon} aria-hidden="true" />
                  <h3>{principle.title}</h3>
                  <p>{principle.description}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <AboutContact />
    </article>
  );
}
