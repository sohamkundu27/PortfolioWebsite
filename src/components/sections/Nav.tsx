"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { analyticsClick, analyticsElement, trackInteraction } from "@/lib/analytics";
import { BrandMark } from "./BrandMark";
import styles from "./nav.module.css";

const NAV_ITEMS = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "awards", label: "Awards" },
  { id: "contact", label: "Contact" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || !menuTrigger.current?.getClientRects().length) return;
      event.preventDefault();
      trackInteraction(analyticsElement("nav.mobile.menu", "Mobile menu", "button", "navigation", "close"), "shortcut");
      setOpen(false);
      menuTrigger.current.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const scrollTo = (id: string) => {
    setOpen(false);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-signal ${
        scrolled ? "bg-bg/85 backdrop-blur-md border-b border-hairline" : "bg-transparent"
      }`}
    >
      <nav className="flex h-16 w-full items-center justify-between gap-4 px-5">
        <BrandMark />
        <div className="hidden shrink-0 md:flex items-center gap-3 font-mono text-xs tracking-[0.14em] uppercase">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              data-analytics-click={analyticsClick(`nav.desktop.${item.id}`, item.label, "button", "navigation", "navigate", { destination: `/#${item.id}` })}
              onClick={() => scrollTo(item.id)}
              className={`focus-ring ${styles.item}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          ref={menuTrigger}
          className="shrink-0 md:hidden focus-ring text-accent-text min-h-11 min-w-11 flex items-center justify-center -mr-2.5"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          data-analytics-click={analyticsClick("nav.mobile.menu", "Mobile menu", "button", "navigation", open ? "close" : "open")}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden bg-bg border-t border-hairline font-mono text-sm uppercase tracking-[0.14em]">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              data-analytics-click={analyticsClick(`nav.mobile.${item.id}`, item.label, "button", "navigation", "navigate", {
                destination: `/#${item.id}`, menu_closed: true,
              })}
              onClick={() => scrollTo(item.id)}
              className={`focus-ring block ${styles.item} ${styles.mobileItem}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
