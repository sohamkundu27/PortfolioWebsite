"use client";

import { useState } from "react";
import { ArrowUpRight, Check, FileText, Github, Globe, Linkedin, Mail, Play, Presentation } from "lucide-react";
import { siteUrl, socialLinks } from "@/content/site";
import posthog from "posthog-js";
import { trackInteraction } from "@/lib/analytics";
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

export function LinkButton({ href, label, iconOnly = false, tabIndex, analyticsEvent }: {
  href: string;
  label: string;
  iconOnly?: boolean;
  tabIndex?: number;
  analyticsEvent?: string;
}) {
  const url = new URL(href, siteUrl);
  const Icon = iconFor(url);
  const profile = socialLinks.find((link) => link.href === href)?.label;
  const analyticsClick = profile === "GitHub" ? "social_github" : profile === "LinkedIn" ? "social_linkedin" : undefined;
  const newTab = url.protocol === "https:" || url.protocol === "http:";
  const [copied, setCopied] = useState(false);

  if (url.protocol === "mailto:") {
    const email = url.pathname;
    return (
      <button
        type="button"
        data-analytics-click={analyticsEvent ?? "social_email"}
        data-clarity-mask="true"
        tabIndex={tabIndex}
        onClick={() => {
          posthog.capture("email_copied");
          trackInteraction(analyticsEvent ?? "social_email");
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
    <a
      href={href}
      data-analytics-click={analyticsEvent ?? analyticsClick}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      tabIndex={tabIndex}
      aria-label={newTab ? `${label} (opens in new tab)` : label}
      onClick={() => {
        posthog.capture("portfolio_link_clicked", {
          link_label: analyticsEvent ?? analyticsClick ?? "portfolio_link",
        });
        trackInteraction(analyticsEvent ?? analyticsClick ?? "portfolio_link");
      }}
      className={`focus-ring corner-frame ${styles.link}`}
    >
      <Icon size={14} aria-hidden="true" />
      {!iconOnly && <span>{label}</span>}
      <ArrowUpRight size={12} className={styles.arrow} aria-hidden="true" />
      <span className="corner-bl" aria-hidden="true" />
      <span className="corner-br" aria-hidden="true" />
    </a>
  );
}
