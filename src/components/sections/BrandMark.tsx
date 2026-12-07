import { siteUrl } from "@/content/site";
import styles from "./nav.module.css";

export function SokuLogo({ className, placement }: { className: string; placement: "header" | "footer" }) {
  const filterId = `soku-accent-${placement}`;
  const decorative = placement === "footer";

  return (
    <svg className={className} viewBox="80 0 822 329" role="img" aria-label={decorative ? undefined : "SOKU"} aria-hidden={decorative || undefined}>
      <defs>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          {/* The original blue has green=144 and the white lettering has green=255. */}
          <feColorMatrix in="SourceGraphic" result="lettering" type="matrix" values="
            0 0 0 0 1
            0 0 0 0 1
            0 0 0 0 1
            0 2.2973 0 0 -1.2973
          " />
          <feFlood className={styles.logoBlue} result="blue" />
          <feComposite in="lettering" in2="blue" operator="over" result="recolored" />
          <feComposite in="recolored" in2="SourceAlpha" operator="in" />
        </filter>
      </defs>
      <image href="/assets/sokulogo.png" width="977" height="329" filter={`url(#${filterId})`} />
    </svg>
  );
}

export function BrandMark() {
  const domain = siteUrl.replace(/^https?:\/\//, "");

  return (
    <div className={styles.brand}>
      <SokuLogo className={styles.logo} placement="header" />
      <span className={styles.brandDivider} aria-hidden="true" />
      <span className={styles.brandDomain}>{domain}</span>
      <span className={`${styles.brandDivider} ${styles.brandDividerTitle}`} aria-hidden="true" />
      <span className={styles.brandTitle}>Engineering Portfolio</span>
    </div>
  );
}
