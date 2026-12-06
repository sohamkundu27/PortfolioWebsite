"use client";

import { ArrowUp } from "lucide-react";
import styles from "./footer.module.css";

export function Footer() {
  function scrollToTop(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <footer data-analytics-section="footer" className="border-t border-hairline py-8">
      <div className="max-w-content mx-auto px-5 sm:px-8 flex flex-col gap-6 items-center font-mono text-[11px] tracking-wide text-muted">
        <a href="#top" data-analytics-click="nav_back-to-top" onClick={scrollToTop} className={`${styles.returnLink} focus-ring`}>
          <span className={styles.radar} aria-hidden="true">
            <ArrowUp size={17} className={styles.arrow} />
          </span>
          <span className={styles.label}>Back to top</span>
        </a>
        <span>© 2026 Soham Kundu</span>
      </div>
    </footer>
  );
}
