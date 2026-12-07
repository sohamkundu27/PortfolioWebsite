"use client";

import { useState } from "react";
import { Check, Github, Linkedin, Mail } from "lucide-react";
import { analyticsClick } from "@/lib/analytics";
import { person } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";

const COPIED_MS = 1800;

export function Contact() {
  const [copied, setCopied] = useState(false);

  return (
    <section id="contact" className="py-24 sm:py-32 border-t border-hairline">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <div className="text-center sm:text-left">
          <SectionLabel label="Contact" />
        </div>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:flex-wrap sm:items-stretch font-mono text-sm">
          <div className="flex justify-center">
            <button
              type="button"
              data-analytics-click={analyticsClick("contact.copy-email", "Copy email", "button", "contact", "copy_email")}
              onClick={() => {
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
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              data-analytics-click={analyticsClick("contact.github", "GitHub", "link", "contact", "open_link")}
              href="https://github.com/sohamkundu27"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring corner-frame relative inline-flex items-center gap-2 px-5 py-3 border border-hairline hover:border-accent hover:text-accent-text transition-colors"
            >
              <Github size={16} /> GitHub
              <span className="corner-bl" aria-hidden="true" />
              <span className="corner-br" aria-hidden="true" />
            </a>
            <a
              data-analytics-click={analyticsClick("contact.linkedin", "LinkedIn", "link", "contact", "open_link")}
              href="https://www.linkedin.com/in/sohamkundu27/"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring corner-frame relative inline-flex items-center gap-2 px-5 py-3 border border-hairline hover:border-accent hover:text-accent-text transition-colors"
            >
              <Linkedin size={16} /> LinkedIn
              <span className="corner-bl" aria-hidden="true" />
              <span className="corner-br" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
