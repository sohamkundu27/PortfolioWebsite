import Image from "next/image";
import { Github, Linkedin, Mail, FileText } from "lucide-react";
import { person, socialLinks, heroDetection } from "@/content/site";
import { HeroCanvasLoader } from "@/components/three/HeroCanvasLoader";
import { LiveClock } from "@/components/ui/live-clock";
import { FrameCounter } from "@/components/ui/frame-counter";

const ICONS = { github: Github, linkedin: Linkedin, email: Mail, external: FileText };

export function Hero() {
  return (
    <section id="top" className="relative min-h-screen w-full overflow-hidden flex items-center pt-16">
      {/* Static poster, always rendered server-side — the real fallback for mobile / reduced motion */}
      <Image
        src="/images/graded/slam-trajectory.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover opacity-70"
        aria-hidden="true"
      />
      <HeroCanvasLoader />

      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-bg/70" aria-hidden="true" />

      {/* HUD corner marks */}
      <div className="hidden sm:block absolute left-5 right-5 top-24 bottom-5 pointer-events-none font-mono text-[11px] tracking-[0.1em] text-muted">
        <div className="absolute top-0 left-0">[ {person.coordinates} ]</div>
        <div className="absolute top-0 right-0 flex gap-3">
          <LiveClock />
          <span className="text-accent-text">TRK 001</span>
        </div>
        <div className="absolute bottom-0 left-0">
          <FrameCounter />
        </div>
        <div className="absolute bottom-0 right-0">SYS NOMINAL</div>
      </div>

      <div className="relative z-10 max-w-content w-full mx-auto px-5 sm:px-8 grid md:grid-cols-[1.3fr_0.7fr] gap-12 items-center">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-accent-text mb-5">[ SOHAM KUNDU · PERCEPTION &amp; AUTONOMY ]</p>
          <h1 className="font-headline text-[15vw] sm:text-7xl lg:text-8xl leading-[0.92] text-[var(--text)]">
            Soham
            <br />
            Kundu
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-[var(--text)] max-w-lg">{person.tagline}</p>
          <p className="mt-2 font-mono text-sm text-muted">
            {person.affiliation} · {person.gradDate}
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            {socialLinks.map((link) => {
              const Icon = ICONS[link.kind];
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target={link.kind === "email" ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  className="focus-ring corner-frame group flex items-center gap-2 px-4 py-2.5 border border-hairline font-mono text-xs tracking-[0.1em] uppercase text-[var(--text)] hover:border-accent hover:text-accent-text transition-colors duration-200"
                >
                  <Icon size={14} aria-hidden="true" />
                  {link.label}
                  <span className="corner-bl" aria-hidden="true" />
                  <span className="corner-br" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[280px]">
          <div className="corner-frame is-active relative aspect-[4/5] w-full border border-hairline bg-surface">
            <div className="absolute inset-0 overflow-hidden">
              <Image
                src={person.headshot}
                alt="Soham Kundu"
                fill
                sizes="280px"
                className="object-cover grayscale-[0.15]"
                priority
              />
            </div>
            <div
              className="absolute border border-accent"
              style={{
                left: `${heroDetection.box.leftPct}%`,
                top: `${heroDetection.box.topPct}%`,
                width: `${heroDetection.box.widthPct}%`,
                height: `${heroDetection.box.heightPct}%`,
              }}
              aria-hidden="true"
            >
              <span className="absolute -top-5 left-0 font-mono text-[10px] tracking-wide text-accent-text bg-bg/80 px-1 whitespace-nowrap">
                {heroDetection.classLabel} {heroDetection.confidence.toFixed(2)} · ID {heroDetection.trackId}
              </span>
            </div>
            <span className="corner-bl" aria-hidden="true" />
            <span className="corner-br" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-[10px] tracking-[0.1em] text-muted text-center">
            YOLO11N · REAL DETECTION OUTPUT
          </p>
        </div>
      </div>
    </section>
  );
}
