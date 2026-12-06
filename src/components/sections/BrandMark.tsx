import { siteUrl } from "@/content/site";
import styles from "./nav.module.css";

export function BrandMark() {
  const domain = siteUrl.replace(/^https?:\/\//, "");

  return (
    <div className={styles.brand}>
      <svg className={styles.monogram} viewBox="0 0 68 56" aria-hidden="true">
        {/* A looped, figure-eight cursive "S" joined into a calligraphic "K"
            (loop, flowing arms, curled tail) by a single connecting stroke. */}
        <path
          d="M 26 6
             A 7 7 0 1 1 18 11
             C 20 14, 22 17, 24 20
             A 11 11 0 1 0 34 25
             C 37 28, 38 33, 35 37
             C 32 40, 28 40, 25 38
             C 29 36, 33 33, 37 31
             M 45 5
             A 7.5 7.5 0 1 1 37 8
             C 38 15, 39 22, 39 29
             C 39 35, 39 41, 39 46
             C 39 50, 35 52, 31 50
             M 39 31 C 45 26, 53 16, 59 7
             M 39 25 C 46 31, 53 38, 62 46"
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
