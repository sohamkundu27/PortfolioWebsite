import Image from "next/image";
import { OrthographicCamera } from "three/src/cameras/OrthographicCamera.js";
import { person, socialLinks, heroDetection } from "@/content/site";
import { DroneMapping } from "@/components/hero/DroneMapping";
import { LiveClock } from "@/components/ui/live-clock";
import { LinkButton } from "@/components/ui/link-button";

function cityCameraMatrix() {
  // The view never rotates. Project it once on the server so the browser
  // gets a fixed camera matrix without the Three.js camera and scene classes.
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(14.5, 10, 14.5);
  camera.lookAt(4.5, 0, 4.5);
  camera.updateMatrixWorld();
  return camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).toArray();
}

export function Hero() {
  return (
    <section id="top" className="relative min-h-screen w-full overflow-hidden flex items-center pt-24 pb-[11.25rem] sm:pt-16 md:min-h-[max(100vh,46rem)] md:pb-0">
      <DroneMapping cameraMatrix={cityCameraMatrix()} />

      <div className="absolute right-5 top-[4.5rem] sm:top-24 pointer-events-none flex items-baseline gap-1.5 font-mono text-[11px] tracking-[0.1em] text-muted">
        <LiveClock />
        <span>·</span>
        <span className="text-accent-text">{person.location}</span>
      </div>

      <div className="relative z-10 max-w-content w-full mx-auto px-5 sm:px-8 grid md:grid-cols-[1.3fr_0.7fr] gap-12 items-center">
        <div className="relative" data-hero-foreground="intro">
          <div
            className="absolute -inset-x-8 -inset-y-10 sm:-inset-x-12 -z-10"
            style={{ background: "radial-gradient(ellipse 88% 96% at 32% 42%, rgba(10,11,12,0.97) 0%, rgba(10,11,12,0.9) 45%, rgba(10,11,12,0.55) 68%, transparent 90%)" }}
            aria-hidden="true"
          />
          <p className="section-label">
            [ SOHAM KUNDU · <span className="inline-block">COMPUTER VISION &amp; ROBOTICS ]</span>
          </p>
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
            {socialLinks.map((link) => <LinkButton key={link.href} href={link.href} label={link.label} />)}
          </div>
        </div>

        <div className="relative ml-auto w-full max-w-[230px]" data-hero-foreground="headshot">
          <div className="corner-frame is-active relative aspect-[4/5] w-full border border-hairline bg-surface">
            <div className="absolute inset-0 overflow-hidden">
              <Image
                src={person.headshot}
                alt="Soham Kundu"
                fill
                sizes="230px"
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
        </div>
      </div>
    </section>
  );
}
