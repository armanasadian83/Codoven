import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { services } from "@/lib/services";
import styles from "./Services.module.css";

const columns = [services.slice(0, 4), services.slice(4)];

export default function Services() {
  return (
    <div className={styles.list}>
      {columns.map((column, index) => (
        <ul className={styles.column} key={index}>
          {column.map(({ id, title }) => (
            <li className={styles.item} key={id}>
              <Link href={"/services/" + id} className={styles.link}>
                <span>{title}</span>
                <ArrowUpLeft size={19} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
