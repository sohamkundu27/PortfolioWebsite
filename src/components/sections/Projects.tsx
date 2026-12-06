"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { analyticsKey } from "@/lib/analytics";
import { projects } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";
import { CornerFrame } from "@/components/ui/corner-frame";
import styles from "./projects.module.css";
import { LinkButton } from "@/components/ui/link-button";

function ProjectTile({ project }: { project: (typeof projects)[number] }) {
  const [flipped, setFlipped] = useState(false);
  const faceButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const interacted = useRef(false);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const category = project.category === "robotics-cv" ? "Robotics / Computer Vision" : "Other";
  const isExternalImage = project.image.startsWith("http");

  useEffect(() => {
    if (interacted.current) (flipped ? backButton : faceButton).current?.focus({ preventScroll: true });
  }, [flipped]);

  function showDetails(next: boolean) {
    interacted.current = true;
    setFlipped(next);
  }

  function handleBackPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  }

  function handleBackClick(e: React.MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("a")) return;
    const start = pointerDownPos.current;
    pointerDownPos.current = null;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return;
    showDetails(false);
  }

  return (
    <CornerFrame
      as="article"
      data-analytics-click={`project_${project.id}`}
      className={`group ${styles.card}`}
    >
      <div className={styles.flip} data-flipped={flipped}>
        <div className={`${styles.face} ${styles.front}`} aria-hidden={flipped}>
          <div className={styles.image}>
            {isExternalImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={project.image}
                alt={project.imageAlt}
                className="h-full w-full object-cover grayscale-[0.3] transition-transform duration-500 ease-signal group-hover:scale-[1.03]"
                loading="lazy"
              />
            ) : (
              <Image
                src={project.image}
                alt={project.imageAlt}
                fill
                sizes="(min-width: 768px) 350px, 84vw"
                className="object-cover transition-transform duration-500 ease-signal group-hover:scale-[1.03]"
              />
            )}
          </div>
          <div className={styles.frontBody}>
            <p className={styles.category}>{category}</p>
            <h3 className="font-headline text-3xl">{project.title}</h3>
            <span className={styles.action} aria-hidden="true">Project details <ArrowUpRight size={14} /></span>
          </div>
          <button
            type="button"
            ref={faceButton}
            tabIndex={flipped ? -1 : 0}
            className={`${styles.open} focus-ring`}
            aria-label={`Show project details for ${project.title}`}
            onClick={() => showDetails(true)}
          />
        </div>

        <div
          className={`${styles.face} ${styles.back}`}
          aria-hidden={!flipped}
          onPointerDown={handleBackPointerDown}
          onClick={handleBackClick}
        >
          <div className={styles.backHeader}>
            <p className={styles.category}>{category}</p>
            <button
              type="button"
              ref={backButton}
              tabIndex={flipped ? 0 : -1}
              className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:right-2 focus:z-10 focus:bg-bg focus:border focus:border-hairline focus:px-2 focus:py-1 focus:font-mono focus:text-[10px] focus:uppercase focus:tracking-wide focus:text-accent-text focus-ring"
              aria-label={`Back to project card for ${project.title}`}
            >
              Back
            </button>
          </div>
          <h3 className="font-headline text-2xl">{project.title}</h3>
          <div className={styles.details} tabIndex={flipped ? 0 : -1} role="group" aria-label="Project description, metrics, and technologies">
            <p className="font-mono text-xs leading-relaxed text-muted">{project.description}</p>

            {project.projectStats && (
              <div className="flex flex-wrap gap-x-5 gap-y-1 py-1 border-y border-hairline">
                {project.projectStats.map((s) => (
                  <div key={s.label} className="font-mono text-[11px]">
                    <span className="text-accent-text">{s.value}</span>{" "}
                    <span className="text-muted">{s.label}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <span key={tag} className="font-mono text-[10px] uppercase tracking-wide text-muted border border-hairline px-1.5 py-0.5">
                  {tag}
                </span>
              ))}
            </div>

          </div>
          <div className="mt-auto pt-2 flex flex-wrap gap-2">
            {project.links.map((link) => (
              <LinkButton key={link.href} href={link.href} label={link.label} tabIndex={flipped ? undefined : -1} analyticsEvent={`project_${project.id}_link_${analyticsKey(link.label)}`} />
            ))}
          </div>
        </div>
      </div>
    </CornerFrame>
  );
}

const orderedProjects = [
  ...projects.filter(({ category }) => category === "robotics-cv"),
  ...projects.filter(({ category }) => category === "other"),
];

export function Projects() {
  return (
    <section id="projects" className="py-24 sm:py-28 border-t border-hairline">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <SectionLabel index="02" label="Projects" />
        <div className={styles.board}>
          {orderedProjects.map((project) => <ProjectTile key={project.id} project={project} />)}
        </div>
      </div>
    </section>
  );
}
