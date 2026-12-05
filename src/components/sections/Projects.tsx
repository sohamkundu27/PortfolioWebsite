import Image from "next/image";
import { Github, ExternalLink, Play, Presentation } from "lucide-react";
import { projects, ProjectLink } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";
import { CornerFrame } from "@/components/ui/corner-frame";
import { DecodeText } from "@/components/ui/decode-text";

function linkIcon(label: string) {
  const l = label.toLowerCase();
  if (l.includes("code")) return Github;
  if (l.includes("slide")) return Presentation;
  if (l.includes("watch") || l.includes("demo")) return Play;
  return ExternalLink;
}

function ProjectLinkButton({ link }: { link: ProjectLink }) {
  const Icon = linkIcon(link.label);
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className="focus-ring corner-frame relative inline-flex items-center gap-1.5 px-3 py-1.5 border border-hairline font-mono text-[11px] uppercase tracking-wide text-[var(--text)] hover:border-accent hover:text-accent-text transition-colors duration-150"
    >
      <Icon size={12} aria-hidden="true" />
      {link.label}
      <span className="corner-bl" aria-hidden="true" />
      <span className="corner-br" aria-hidden="true" />
    </a>
  );
}

function ProjectTile({ project }: { project: (typeof projects)[number] }) {
  const isExternalImage = project.image.startsWith("http");

  return (
    <CornerFrame
      as="article"
      className="group relative min-w-0 border border-hairline bg-surface flex flex-col"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-hairline">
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
            sizes={project.category === "robotics-cv"
              ? "(min-width: 1400px) 432px, (min-width: 1024px) 33vw, 100vw"
              : "(min-width: 1400px) 658px, (min-width: 768px) 50vw, 100vw"}
            className="object-cover transition-transform duration-500 ease-signal group-hover:scale-[1.03]"
          />
        )}
        {project.category === "robotics-cv" && (
          <div className="absolute top-2 left-2 font-mono text-[10px] tracking-wide text-accent-text bg-bg/70 px-1.5 py-0.5">
            CV OUTPUT
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col gap-3 flex-1">
        <h3 className="font-headline text-2xl">
          <DecodeText text={project.title} />
        </h3>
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

        <div className="mt-auto pt-2 flex flex-wrap gap-2">
          {project.links.map((link) => (
            <ProjectLinkButton key={link.href} link={link} />
          ))}
        </div>
      </div>
    </CornerFrame>
  );
}

const roboticsCv = projects.filter((p) => p.category === "robotics-cv");
const other = projects.filter((p) => p.category === "other");

export function Projects() {
  return (
    <section id="projects" className="py-24 sm:py-28 border-t border-hairline">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <SectionLabel index="02" label="Projects" />
        <h2 className="font-headline text-4xl sm:text-5xl mt-3 mb-10">Field Notes</h2>

        <p className="font-mono text-xs tracking-[0.14em] text-muted mb-4">ROBOTICS / COMPUTER VISION</p>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {roboticsCv.map((project) => (
            <ProjectTile key={project.id} project={project} />
          ))}
        </div>

        <p className="font-mono text-xs tracking-[0.14em] text-muted mt-14 mb-4">OTHER</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {other.map((project) => (
            <ProjectTile key={project.id} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
}
