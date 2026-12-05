import { ArrowUpRight, FileText, Github, Globe, Linkedin, Mail, Play, Presentation } from "lucide-react";
import { siteUrl } from "@/content/site";
import styles from "./link-button.module.css";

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

export function LinkButton({ href, label, iconOnly = false }: {
  href: string;
  label: string;
  iconOnly?: boolean;
}) {
  const url = new URL(href, siteUrl);
  const Icon = iconFor(url);
  const newTab = url.protocol === "https:" || url.protocol === "http:";

  return (
    <a
      href={href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      aria-label={newTab ? `${label} (opens in new tab)` : label}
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
