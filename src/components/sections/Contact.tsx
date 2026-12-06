"use client";

import { useState } from "react";
import { Check, Github, Linkedin, Mail } from "lucide-react";
import { person } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";
import posthog from "posthog-js";

const COPIED_MS = 1800;

export function Contact() {
  const [copied, setCopied] = useState(false);

  return (
    <section id="contact" className="py-24 sm:py-32 border-t border-hairline">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <SectionLabel index="04" label="Contact" />

        <div className="flex flex-wrap gap-4 font-mono text-sm">
          <button
            type="button"
            data-analytics-click="contact_email"
            data-clarity-mask="true"
            onClick={() => {
              posthog.capture("email_copied");
              navigator.clipboard.writeText(person.email);
              setCopied(true);
              setTimeout(() => setCopied(false), COPIED_MS);
            }}
            aria-label={copied ? `Copied ${person.email} to clipboard` : `Copy email address ${person.email}`}
            className="focus-ring corner-frame relative inline-flex items-center gap-2 px-5 py-3 border border-hairline hover:border-accent hover:text-accent-text transition-colors"
          >
            {copied ? <Check size={16} /> : <Mail size={16} />} {copied ? "COPIED" : person.email}
            <span className="corner-bl" aria-hidden="true" />
            <span className="corner-br" aria-hidden="true" />
          </button>
          <a
            data-analytics-click="contact_github"
            href="https://github.com/sohamkundu27"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => posthog.capture("portfolio_link_clicked", { link_label: "github" })}
            className="focus-ring corner-frame relative inline-flex items-center gap-2 px-5 py-3 border border-hairline hover:border-accent hover:text-accent-text transition-colors"
          >
            <Github size={16} /> GitHub
            <span className="corner-bl" aria-hidden="true" />
            <span className="corner-br" aria-hidden="true" />
          </a>
          <a
            data-analytics-click="contact_linkedin"
            href="https://www.linkedin.com/in/sohamkundu27/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => posthog.capture("portfolio_link_clicked", { link_label: "linkedin" })}
            className="focus-ring corner-frame relative inline-flex items-center gap-2 px-5 py-3 border border-hairline hover:border-accent hover:text-accent-text transition-colors"
          >
            <Linkedin size={16} /> LinkedIn
            <span className="corner-bl" aria-hidden="true" />
            <span className="corner-br" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
