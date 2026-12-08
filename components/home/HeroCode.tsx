import { Files, GitBranch, Search, FileCode2, Check } from "lucide-react";
import styles from "./HeroCode.module.css";

/** Decorative CSS-only typing loop; it never enters the keyboard or screen-reader flow. */
export default function HeroCode() {
  return (
    <div className={styles.slot} aria-hidden="true" dir="ltr">
      <div className={styles.editor}>
        <div className={styles.titlebar}>
          <div className={styles.windowDots}>
            <i />
            <i />
            <i />
          </div>
          <span>codoven — workspace</span>
          <span className={styles.titleMark}>&lt;/&gt;</span>
        </div>
        <div className={styles.workspace}>
          <div className={styles.activitybar}>
            <Files size={16} strokeWidth={1.5} />
            <Search size={16} strokeWidth={1.5} />
            <GitBranch size={16} strokeWidth={1.5} />
          </div>
          <div className={styles.document}>
            <div className={styles.tabs}>
              <span className={styles.activeTab}>
                <FileCode2 size={12} />
                index.ts
                <span className={styles.modified} />
              </span>
            </div>
            <div className={styles.code}>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>1</span>
                <code className={`${styles.typed} ${styles.first}`}>
                  <span className={styles.keyword}>const</span> app ={" "}
                  <span className={styles.keyword}>await</span>{" "}
                  <span className={styles.object}>codoven</span>.
                  <span className={styles.method}>build</span>({"{"}
                </code>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>2</span>
                <code className={`${styles.typed} ${styles.second}`}>
                  {"  "}
                  <span className={styles.property}>idea</span>:{" "}
                  <span className={styles.string}>"your next chapter"</span>,
                </code>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNumber}>3</span>
                <code className={`${styles.typed} ${styles.third}`}>
                  {"});"}
                </code>
              </div>
            </div>
          </div>
        </div>
        <div className={styles.statusbar}>
          <span>
            <GitBranch size={10} /> main
          </span>
          <span>
            <Check size={10} /> TypeScript
          </span>
        </div>
      </div>
    </div>
  );
}
