import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { aboutContactFields } from "@/lib/about";
import styles from "./AboutContact.module.css";

export default function AboutContact() {
  return (
    <section
      id="about-contact"
      className={`container ${styles.section}`}
      aria-labelledby="about-contact-title"
    >
      <div className={styles.intro}>
        <h2 id="about-contact-title">ارتباط با کدوون</h2>
        <p>
          اگر به دنبال راهکاری هماهنگ با شیوه کار سازمانتان هستید، از همین گفتگو
          شروع کنیم.
        </p>
        <Link href="/contact" className={styles.contactLink}>
          شروع یک گفتگو
          <ArrowUpLeft size={20} strokeWidth={1.7} aria-hidden="true" />
        </Link>
      </div>
      <dl className={styles.details}>
        {aboutContactFields.map((field) => (
          <div key={field.id} className={styles.field} data-contact-field={field.id}>
            <dt>{field.label}</dt>
            <dd>{field.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
