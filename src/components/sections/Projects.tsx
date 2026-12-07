"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { analyticsClick, analyticsElement, contentProperties, trackInteraction } from "@/lib/analytics";
import { projects } from "@/content/site";
import { DecryptText } from "@/components/ui/decrypt-text";
import { SectionLabel } from "@/components/ui/section-label";
import { CornerFrame } from "@/components/ui/corner-frame";
import styles from "./projects.module.css";
import { LinkButton } from "@/components/ui/link-button";

function ProjectTile({ project }: { project: (typeof projects)[number] }) {
  const [flipped, setFlipped] = useState(false);
  const faceButton = useRef<HTMLButtonElement>(null);
  const backFace = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const category = project.category === "robotics-cv" ? "Robotics / Computer Vision" : "Other";
  const isExternalImage = project.image.startsWith("http");

  useEffect(() => {
    if (interacted.current) (flipped ? backFace : faceButton).current?.focus({ preventScroll: true });
  }, [flipped]);

  const details = contentProperties("project", project.id, project.title);

  function showDetails(next: boolean, input_method: "pointer" | "keyboard", method: "click" | "shortcut" = "click") {
    if (next === flipped) return;
    trackInteraction(analyticsElement(
      `projects.${project.id}.${next ? "open" : "close"}`, project.title, "card", "projects",
      next ? "open" : "close", { ...details, input_method },
    ), method);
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
    showDetails(false, e.detail === 0 ? "keyboard" : "pointer");
  }

  function handleBackKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      showDetails(false, "keyboard", "shortcut");
    }
  }

  return (
    <CornerFrame
      as="article"
      data-analytics-project={JSON.stringify(details)}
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
            <DecryptText as="p" className={styles.category} text={category} id={`project-category-front-${project.id}`} />
            <DecryptText as="h3" className="font-headline text-3xl" text={project.title} id={`project-title-front-${project.id}`} />
            <span className={styles.action} aria-hidden="true">Project details <ArrowUpRight size={14} /></span>
          </div>
          <button
            type="button"
            ref={faceButton}
            tabIndex={flipped ? -1 : 0}
            className={`${styles.open} focus-ring`}
            aria-label={`Show project details for ${project.title}`}
            onClick={(event) => showDetails(true, event.detail === 0 ? "keyboard" : "pointer")}
          />
        </div>

        <div
          ref={backFace}
          className={`${styles.face} ${styles.back} focus-ring`}
          aria-hidden={!flipped}
          tabIndex={flipped ? 0 : -1}
          role="group"
          aria-label={`Project details for ${project.title}. Click anywhere, or press Escape, to return to the card front.`}
          onPointerDown={handleBackPointerDown}
          onClick={handleBackClick}
          onKeyDown={handleBackKeyDown}
        >
          <div className={styles.backHeader}>
            <DecryptText as="p" className={styles.category} text={category} id={`project-category-back-${project.id}`} />
          </div>
          <DecryptText as="h3" className="font-headline text-2xl" text={project.title} id={`project-title-back-${project.id}`} />
          <div className={styles.details} tabIndex={flipped ? 0 : -1} role="group" aria-label={project.benchmark ? "Benchmark metrics, project description, and technologies" : "Project description and technologies"}>
            {project.benchmark && (
              <div className="border-y border-hairline py-1 font-mono text-[11px]">
                <p className="mb-1 text-muted">{project.benchmark.scope}</p>
                <dl className="flex flex-wrap gap-x-5 gap-y-1">
                  {project.benchmark.results.map(({ label, value, context }) => (
                    <div key={label} className="flex flex-wrap items-baseline gap-x-1.5">
                      <dt className="order-1 text-muted uppercase">{label}</dt>
                      <dd className="text-accent-text">{value}</dd>
                      <dd className="order-2 basis-full text-muted">{context}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <p className="font-mono text-xs leading-relaxed text-muted">{project.description}</p>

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
              <LinkButton key={link.id} href={link.href} label={link.label} tabIndex={flipped ? undefined : -1}
                analyticsClick={analyticsClick(`projects.${project.id}.${link.id}`, `${project.title} · ${link.label}`, "link", "projects", "open_link", details)} />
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
        <SectionLabel label="Projects" />
        <div className={styles.board}>
          {orderedProjects.map((project) => <ProjectTile key={project.id} project={project} />)}
        </div>
      </div>
    </section>
  );
}
