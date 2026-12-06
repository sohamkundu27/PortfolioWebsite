"use client";

import { ArrowUp } from "lucide-react";
import styles from "./footer.module.css";

export function Footer() {
  function scrollToTop(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    document.getElementById("top")?.focus({ preventScroll: true });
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
        <div className="flex flex-col items-center gap-2 text-center">
          <span>© 2026 Soham Kundu</span>
          <details className="max-w-sm" data-analytics-privacy="" hidden>
            <summary className="cursor-pointer underline underline-offset-4">Privacy</summary>
            <p className="mt-2">When enabled, PostHog measures visits and interactions without analytics cookies or recordings. It estimates daily visitors using network and browser information, and receives country-level location. <a href="https://posthog.com/privacy" data-analytics-click="analytics_posthog_privacy_statement" className="underline">PostHog privacy policy</a>.</p>
            <button type="button" data-analytics-choice="" className="mt-2 min-h-11 underline underline-offset-4" hidden />
          </details>
        </div>
      </div>
    </footer>
  );
}
