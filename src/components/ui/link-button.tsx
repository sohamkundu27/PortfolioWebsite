"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, FileText, Github, Globe, Linkedin, Mail, Play, Presentation } from "lucide-react";
import { siteUrl } from "@/content/site";
import styles from "./link-button.module.css";

const COPIED_MS = 1800;

function iconFor(url: URL) {
  const host = url.hostname;
  const path = url.pathname.toLowerCase();

  if (url.protocol === "mailto:") return Mail;
  if (/(^|\.)github\.com$/.test(host)) return Github;
  if (/(^|\.)linkedin\.com$/.test(host)) return Linkedin;
  if (/(^|\.)(youtube\.com|youtu\.be|vimeo\.com)$/.test(host)
    || /\.(mp4|webm|mov)$/.test(path) || /\/demos?(\/|$)/.test(path)) return Play;
  if (path.startsWith("/presentations/")) return Presentation;
  if (/(^|\.)(arxiv\.org|doi\.org)$/.test(host)
    || /\.(pdf|docx?)$/.test(path) || /\/(articles?|blog|papers?|publications?)(\/|$)/.test(path)) return FileText;
  return Globe;
}

export function LinkButton({ href, label, iconOnly = false, tabIndex }: {
  href: string;
  label: string;
  iconOnly?: boolean;
  tabIndex?: number;
}) {
  const url = new URL(href, siteUrl);
  // Static files such as the presentation HTML keep their existing new-tab behavior.
  const isRoute = href.startsWith("/") && !href.startsWith("//") && !/\.\w+$/.test(url.pathname);
  const Anchor = isRoute ? Link : "a";
  const Icon = isRoute ? FileText : iconFor(url);
  const newTab = !isRoute && (url.protocol === "https:" || url.protocol === "http:");
  const [copied, setCopied] = useState(false);

  if (url.protocol === "mailto:") {
    const email = url.pathname;
    return (
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={() => {
          navigator.clipboard.writeText(email);
          setCopied(true);
          setTimeout(() => setCopied(false), COPIED_MS);
        }}
        aria-label={copied ? `Copied ${email} to clipboard` : `Copy email address ${email}`}
        className={`focus-ring corner-frame ${styles.link}`}
      >
        {copied ? <Check size={14} aria-hidden="true" /> : <Icon size={14} aria-hidden="true" />}
        {!iconOnly && <span>{copied ? "COPIED" : label}</span>}
        <span className="corner-bl" aria-hidden="true" />
        <span className="corner-br" aria-hidden="true" />
      </button>
    );
  }

  return (
    <Anchor
      href={href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      tabIndex={tabIndex}
      aria-label={newTab ? `${label} (opens in new tab)` : label}
      className={`focus-ring corner-frame ${styles.link}`}
    >
      <Icon size={14} aria-hidden="true" />
      {!iconOnly && <span>{label}</span>}
      {newTab && <ArrowUpRight size={12} className={styles.arrow} aria-hidden="true" />}
      <span className="corner-bl" aria-hidden="true" />
      <span className="corner-br" aria-hidden="true" />
    </Anchor>
  );
}
