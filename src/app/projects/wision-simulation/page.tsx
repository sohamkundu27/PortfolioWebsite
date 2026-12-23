import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CornerFrame } from "@/components/ui/corner-frame";
import { SectionLabel } from "@/components/ui/section-label";
import { wisionSimulation as project } from "@/content/site";

export const metadata: Metadata = {
  title: project.title,
  description: project.description,
};

const highlights = [
  "6 maps built from CARLA's own assets and verified end to end, sharing a library of 93 vehicle, pedestrian and prop types.",
  "Bit-exact ground truth: 84 of 84 arrays identical to the baseline after every change, and 67 tests pass on Mitsuba 3.8.0 and the lab's ToF fork.",
  "Placed on the road: vehicles sit within 1.5 to 3.7 cm of the ground (1,300 checks per town).",
  "Night lighting that leaves the ground truth untouched: 654 light sources in one frame, with headlights glowing from the cars' own lenses.",
  "Road markings recovered: 7,369 pixels changed on one test frame, every one on a painted line.",
];

const demo = [
  {
    src: "/images/wision-simulation/road_paint_aerial_unreal_vs_mitsuba.jpg",
    width: 1019,
    height: 539,
    alt: "Overhead CARLA and Mitsuba views of the same intersection with a yellow grid, striped crosswalks and turn arrows.",
    caption: "Road paint vs. CARLA. CARLA's own aerial view (left) and the pipeline's render (right): lane lines, crosswalks and arrows land in the same places.",
  },
  {
    src: "/images/wision-simulation/all_fixes_night_before_after.jpg",
    width: 1280,
    height: 348,
    alt: "Two nighttime views of an oncoming truck. The right view adds glowing headlights, white truck lettering, lane markings and a red hood.",
    caption: "Night, before and after. Road paint, lit headlights, truck lettering and the car's hood now render. Ground truth is identical.",
  },
  {
    src: "/images/wision-simulation/headlight_beam_truck_off_on_diff.jpg",
    width: 1280,
    height: 248,
    alt: "Rear view of a truck with lights off and on. The difference image isolates the white beam on the road and red light behind the truck.",
    caption: "Headlights. Lights off, lights on, and the difference: the beam lands on the road ahead and the tail lights glow red.",
  },
  {
    src: "/images/wision-simulation/decal_truck_before_after_carla.jpg",
    width: 1260,
    height: 277,
    alt: "A red truck with a blank side panel, the same panel with white lettering restored, and the CARLA street view of the truck.",
    caption: "Truck lettering. Before, with the texture restored, and CARLA's own render for reference.",
  },
];

const contributions = [
  "Mine: the CARLA-to-Mitsuba bridge (config API, asset library, loader, night lighting, road paint, scene editing, test suite), built with a PhD student in the lab who owns the fog and fusion side. I used AI coding agents (Claude Code and Codex) and verified everything with bitwise tests and screenshots against CARLA's own renders.",
  "Not shared: the fusion method, fog results and paper are unpublished.",
  "Limits: a simulator, not validated against real hardware. Road paint covers Town10 only so far.",
];

function ProjectList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 leading-relaxed marker:text-accent-text">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

export default function WisionSimulation() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <Link href="/#experience" className="focus-ring inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest hover:text-accent-text">
        <ArrowLeft size={16} className="text-accent-text" aria-hidden="true" /> Experience
      </Link>
      <article className="mt-6 space-y-8 sm:space-y-10">
        <header className="border-b border-hairline pb-6">
          <h1 className="text-balance font-headline text-4xl font-bold sm:text-5xl lg:text-6xl">
            {project.title}
          </h1>
          <ul className="mt-5 flex flex-wrap gap-1.5">
            {project.tags.map((tag) => (
              <li key={tag} className="border border-hairline px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted">
                {tag}
              </li>
            ))}
          </ul>
        </header>

        <section>
          <SectionLabel label="Summary" />
          <p className="text-base leading-relaxed sm:text-lg">{project.description}</p>
        </section>
        <section>
          <SectionLabel label="Demo" />
          <div className="space-y-10">
            {demo.map(({ src, width, height, alt, caption }, index) => (
              <figure key={src}>
                <CornerFrame active>
                  <a href={src} className="focus-ring block cursor-zoom-in">
                    <Image
                      src={src}
                      width={width}
                      height={height}
                      alt={alt}
                      priority={index === 0}
                      unoptimized
                      className="h-auto w-full"
                    />
                  </a>
                </CornerFrame>
                <figcaption className="mt-3 text-sm leading-relaxed text-muted">{caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
        <section className="border-t border-hairline pt-8">
          <SectionLabel label="Highlights" />
          <ProjectList items={highlights} />
        </section>
        <section>
          <SectionLabel label="What is mine, and what is not" />
          <ProjectList items={contributions} />
        </section>
      </article>
    </main>
  );
}
