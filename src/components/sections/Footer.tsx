"use client";

import { ArrowUp } from "lucide-react";
import { useRef } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import styles from "./footer.module.css";

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function Footer() {
  const reducedMotion = useReducedMotion();
  const raf = useRef(0);

  function scrollToTop(event: React.MouseEvent) {
    event.preventDefault();
    cancelAnimationFrame(raf.current);
    if (reducedMotion) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const start = window.scrollY;
    if (start <= 0) return;
    const duration = Math.min(1400, Math.max(650, start * 0.55));
    const startTime = performance.now();
    // "instant" is required here, not "auto" -- "auto" defers to the page's
    // own scroll-behavior: smooth, which would retarget a fresh CSS-driven
    // animation on every one of these per-frame calls instead of jumping.
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      window.scrollTo({ top: start * (1 - easeInOutCubic(t)), behavior: "instant" });
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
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
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
          <span>© 2026 Soham Kundu</span>
          <details className="max-w-sm text-center" data-analytics-privacy="">
            <summary className="cursor-pointer underline underline-offset-4">Privacy</summary>
            <p className="mt-2">When enabled, PostHog measures visits and interactions without analytics cookies or recordings. It estimates daily visitors using network and browser information, and receives country-level location. <a href="https://posthog.com/privacy" data-analytics-click="analytics_posthog_privacy_statement" className="underline">PostHog privacy policy</a>.</p>
            <button type="button" data-analytics-choice="" className="mt-2 min-h-11 underline underline-offset-4" hidden />
          </details>
        </div>
      </div>
    </footer>
  );
}
