import { siteUrl } from "@/content/site";
import styles from "./robotics-hero.module.css";

// A minimal personal wordmark for the hero's top-left corner: a custom
// cursive "SK" monogram (hand-drawn path, no font/icon dependency) next to
// the domain and a title, separated by hairline dividers.
export function BrandMark() {
  const domain = siteUrl.replace(/^https?:\/\//, "");

  return (
    <div className={styles.brand}>
      <svg className={styles.monogram} viewBox="0 0 64 44" aria-hidden="true">
        <path
          d="M 30 8 C 20 3, 7 6, 7 13 C 7 19, 17 19, 22 22 C 28 25, 28 31, 19 34 C 11 37, 2 34, 2 29
             M 22 33 C 29 30, 35 26, 41 24
             M 41 9 C 39 6, 37 7, 38 11 C 39 16, 41 20, 41 24 C 41 29, 41 34, 41 38
             M 41 22 C 44 16, 48 11, 59 6
             M 42 25 C 46 31, 52 36, 62 40"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      <span className={styles.brandDivider} aria-hidden="true" />
      <span className={styles.brandDomain}>{domain}</span>
      <span className={`${styles.brandDivider} ${styles.brandDividerTitle}`} aria-hidden="true" />
      <span className={styles.brandTitle}>Engineering Portfolio</span>
    </div>
  );
}
