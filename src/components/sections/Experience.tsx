"use client";

import { useState } from "react";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { experience } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";

function ExperienceRow({ item, index }: { item: (typeof experience)[number]; index: number }) {
  const [open, setOpen] = useState(false);

  return (
    <li className="border-b border-hairline">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="focus-ring w-full flex items-center gap-3 sm:gap-4 py-4 text-left font-mono text-xs sm:text-sm hover:bg-surface/50 transition-colors duration-150 px-2"
      >
        <span
          className={`relative h-9 w-9 shrink-0 border border-hairline overflow-hidden ${
            item.logoTreatment === "card" ? "bg-[#F6F4EF]" : ""
          }`}
        >
          <Image
            src={item.logo}
            alt=""
            fill
            sizes="36px"
            className={item.logoTreatment === "card" ? "object-contain p-1" : "object-cover"}
          />
        </span>
        <span className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4 flex-1 min-w-0">
          <span className="text-accent-text w-full sm:w-48 shrink-0">
            {item.start} — {item.end}
          </span>
          <span className="text-[var(--text)] flex-1 uppercase tracking-[0.04em] truncate">
            {item.company} <span className="text-muted">·</span> {item.position}
          </span>
        </span>
        <span className="text-muted shrink-0">{open ? "[-]" : "[+]"}</span>
      </button>

      {open && (
        <div className="px-2 pb-6 pl-2 sm:pl-[260px] font-mono text-xs sm:text-sm space-y-3 max-w-2xl">
          <p className="text-muted">
            {item.employmentType} · {item.location}
          </p>
          <p className="text-[var(--text)] leading-relaxed">{item.description}</p>
          <div className="flex flex-wrap gap-2">
            {item.tags.map((tag) => (
              <span key={tag} className="border border-hairline px-2 py-1 text-[10px] uppercase tracking-wide text-muted">
                {tag}
              </span>
            ))}
          </div>
          {item.links && (
            <div className="flex flex-wrap gap-4 pt-1">
              {item.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-ring inline-flex items-center gap-1 text-accent-text hover:underline"
                >
                  <ExternalLink size={12} aria-hidden="true" />
                  {link.label}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function Experience() {
  return (
    <section id="experience" className="py-24 sm:py-28">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <SectionLabel index="01" label="Experience" />
        <h2 className="font-headline text-4xl sm:text-5xl mt-3 mb-10">Mission Log</h2>
        <ul>
          {experience.map((item, i) => (
            <ExperienceRow key={item.id} item={item} index={i} />
          ))}
        </ul>
      </div>
    </section>
  );
}
