import { Github, Linkedin, Mail } from "lucide-react";
import { person } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";

export function Contact() {
  return (
    <section id="contact" className="py-24 sm:py-32 border-t border-hairline">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <SectionLabel index="05" label="Contact" />
        <h2 className="font-headline text-[18vw] sm:text-8xl lg:text-9xl leading-[0.9] mt-4">
          Let&apos;s
          <br />
          Build
        </h2>

        <div className="mt-10 flex flex-wrap gap-4 font-mono text-sm">
          <a
            href={`mailto:${person.email}`}
            className="focus-ring corner-frame relative inline-flex items-center gap-2 px-5 py-3 border border-hairline hover:border-accent hover:text-accent-text transition-colors"
          >
            <Mail size={16} /> {person.email}
            <span className="corner-bl" aria-hidden="true" />
            <span className="corner-br" aria-hidden="true" />
          </a>
          <a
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
    </section>
  );
}
