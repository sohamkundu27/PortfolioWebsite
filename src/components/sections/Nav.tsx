"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { LogoMark } from "@/components/ui/logo-mark";

const NAV_ITEMS = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "awards", label: "Awards" },
  { id: "contact", label: "Contact" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id: string) => {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-signal ${
        scrolled ? "bg-bg/85 backdrop-blur-md border-b border-hairline" : "bg-transparent"
      }`}
    >
      <nav className="max-w-content mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <button
          onClick={() => scrollTo("top")}
          className="focus-ring"
          aria-label="SOKU — back to top"
        >
          <LogoMark className="h-6 w-auto" />
        </button>

        <div className="hidden md:flex items-center gap-8 font-mono text-xs tracking-[0.14em] uppercase">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => scrollTo(item.id)}
              className="focus-ring text-muted hover:text-accent-text transition-colors duration-200"
            >
              {item.label}
            </button>
          ))}
          <span className="flex items-center gap-2 pl-4 border-l border-hairline text-[var(--text)]">
            <span className="status-dot h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            STATUS: NOMINAL
          </span>
        </div>

        <button
          className="md:hidden focus-ring text-[var(--text)]"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden bg-bg border-t border-hairline font-mono text-sm uppercase tracking-[0.14em]">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => scrollTo(item.id)}
              className="focus-ring block w-full text-left px-5 py-4 border-b border-hairline text-muted hover:text-accent-text"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
