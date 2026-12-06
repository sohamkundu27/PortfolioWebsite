"use client";

import { ArrowUp } from "lucide-react";
import { Monogram } from "./BrandMark";
import styles from "./footer.module.css";

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

// ~4x slower than the browser's native smooth-scroll duration, by request.
const BACK_TO_TOP_MS = 1600;

export function Footer() {
  function scrollToTop(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.getElementById("top")?.focus({ preventScroll: true });
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startY = window.scrollY;
    if (reduceMotion || startY === 0) {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    const start = performance.now();
    function step(now: number) {
      const t = Math.min(1, (now - start) / BACK_TO_TOP_MS);
      window.scrollTo({ top: Math.round(startY * (1 - easeInOutCubic(t))), behavior: "instant" });
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  return (
    <footer data-analytics-section="footer" className="relative border-t border-hairline pb-20 pt-8 min-[672px]:pb-8">
      <Monogram className={styles.monogram} />
      <div className="max-w-content mx-auto px-5 sm:px-8 flex flex-col gap-6 items-center font-mono text-[11px] tracking-wide text-muted">
        <a href="#top" data-analytics-click="nav_back-to-top" onClick={scrollToTop} className={`${styles.returnLink} focus-ring`}>
          <span className={styles.radar} aria-hidden="true">
            <ArrowUp size={17} className={styles.arrow} />
          </span>
          <span className={styles.label}>Back to top</span>
        </a>
        <div className="flex w-full flex-col items-center gap-2 px-16 text-center sm:px-0">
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
