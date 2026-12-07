"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useRef } from "react";
import { analyticsClick } from "@/lib/analytics";
import { DecryptText } from "@/components/ui/decrypt-text";
import { SokuLogo } from "./BrandMark";
import styles from "./footer.module.css";

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

// ~4x slower than the browser's native smooth-scroll duration, by request.
const BACK_TO_TOP_MS = 1600;

export function Footer() {
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function scrollToTop(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    cancelAnimationFrame(frame.current);
    document.getElementById("top")?.focus({ preventScroll: true });
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const startY = window.scrollY;
    if (reduceMotion.matches || startY === 0) {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    let previous = performance.now();
    let elapsed = 0;
    function step(now: number) {
      if (!document.hidden) elapsed += Math.min(Math.max(now - previous, 0), 50);
      previous = now;
      const t = reduceMotion.matches ? 1 : Math.min(1, elapsed / BACK_TO_TOP_MS);
      const y = Math.round(startY * (1 - easeInOutCubic(t)));
      window.scrollTo({ top: y, behavior: "instant" });
      // Stop as soon as we've visibly reached the top, not just when t hits
      // 1 -- otherwise a few trailing no-op frames can still reassert y=0
      // and clobber a scroll a user starts right after (e.g. a nav click).
      if (t < 1 && y > 0) frame.current = requestAnimationFrame(step);
    }
    frame.current = requestAnimationFrame(step);
  }

  return (
    <footer data-analytics-section="footer" className="relative border-t border-hairline pb-20 pt-8 min-[672px]:pb-8">
      <SokuLogo className={styles.watermark} placement="footer" />
      <div className="max-w-content mx-auto px-5 sm:px-8 flex flex-col gap-6 items-center font-mono text-[11px] tracking-wide text-muted">
        <a href="#top" data-analytics-click={analyticsClick("footer.back-to-top", "Back to top", "link", "footer", "navigate")} onClick={scrollToTop} className={`${styles.returnLink} focus-ring`}>
          <span className={styles.radar} aria-hidden="true">
            <ArrowUp size={17} className={styles.arrow} />
          </span>
          <DecryptText as="span" className={styles.label} text="Back to top" id="footer-back-to-top" />
        </a>
        <div className="flex w-full flex-col items-center gap-2 text-center">
          <DecryptText as="span" text="© 2026 Soham Kundu" id="footer-copyright" />
          <details className="max-w-sm" data-analytics-privacy="" hidden>
            <summary className="cursor-pointer underline underline-offset-4">Privacy</summary>
            <p className="mt-2">When enabled, PostHog measures visits and interactions without analytics cookies or recordings. It estimates daily visitors using network and browser information, and receives country-level location. <a href="https://posthog.com/privacy" data-analytics-click={analyticsClick("footer.posthog-privacy", "PostHog privacy policy", "link", "footer", "open_link")} className="underline">PostHog privacy policy</a>.</p>
            <button type="button" data-analytics-choice="" className="mt-2 min-h-11 underline underline-offset-4" hidden />
          </details>
        </div>
      </div>
    </footer>
  );
}
