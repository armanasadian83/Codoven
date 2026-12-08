import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUpLeft, ChevronDown, MessagesSquare, Plus } from "lucide-react";
import ProcessJourney from "@/components/process/ProcessJourney";
import PreparationChecklist from "@/components/process/PreparationChecklist";
import { processFaqs } from "@/lib/process";
import styles from "./ProcessPage.module.css";

export const metadata: Metadata = {
  title: "مسیر همکاری | کدوون",
  description:
    "مسیر همکاری با کدوون؛ از شناخت فرایندهای سازمان و تعریف دامنه تا طراحی، توسعه، آزمون و استقرار، با مسئولیت‌ها و خروجی‌های روشن در هر مرحله.",
};

export default function ProcessPage() {
  return (
    <article className={styles.page}>
      <header className={styles.hero}>
        <div className="container">
          <h1>همکاری روشن،<span>از اولین گفتگو تا استقرار.</span></h1>
          <p>
            هر مرحله، یک تصمیم مشترک و یک خروجی مشخص؛ تا راهکار شما با شیوه کار
            سازمان هماهنگ شود.
          </p>
          <div className={styles.heroActions}>
            <Link href="/contact" className={styles.primary}>
              گفتگو درباره پروژه<ArrowUpLeft size={20} strokeWidth={1.7} aria-hidden="true" />
            </Link>
            <a href="#journey" className={styles.secondary}>
              دیدن مراحل همکاری<ArrowDown size={18} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <ProcessJourney />

      <section className={styles.preparation} aria-labelledby="process-preparation-title">
        <div className={`container ${styles.preparationInner}`}>
          <div className={styles.preparationIntro}>
            <h2 id="process-preparation-title">برای گفتگوی اول،<span>از همین‌جا شروع کنید.</span></h2>
            <p>
              لازم نیست پاسخ همه سؤال‌ها را بدانید؛ چند نکته ساده، شروع گفتگو را
              روشن‌تر می‌کند.
            </p>
            <span className={styles.conversationIcon}><MessagesSquare size={34} strokeWidth={1.4} aria-hidden="true" /></span>
          </div>
          <PreparationChecklist />
        </div>
      </section>

      <section className={`container ${styles.questions}`} aria-labelledby="process-questions-title">
        <div className={styles.questionsIntro}>
          <h2 id="process-questions-title">پیش از شروع همکاری</h2>
          <p>پاسخ چند پرسش برای اینکه با تصویر روشن‌تری گفتگو را شروع کنیم.</p>
        </div>
        <div className={styles.faqList}>
          {processFaqs.map((faq, index) => (
            <details key={faq.question} name="process-questions" open={index === 0}>
              <summary>
                <span>{faq.question}</span>
                <Plus className={styles.closedIcon} size={20} strokeWidth={1.6} aria-hidden="true" />
                <ChevronDown className={styles.openIcon} size={20} strokeWidth={1.6} aria-hidden="true" />
              </summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <div className={`container ${styles.closingWrap}`}>
        <aside className={styles.closing} aria-labelledby="process-start-title">
          <div>
            <h2 id="process-start-title">قدم اول، شناخت مسئله شماست.</h2>
            <p>از جریان کار سازمانتان بگویید؛ مسیر همکاری را با هم روشن می‌کنیم.</p>
          </div>
          <Link href="/contact" className={styles.primary}>
            شروع یک گفتگو<ArrowUpLeft size={20} strokeWidth={1.7} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </article>
  );
}
