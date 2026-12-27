import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { GitSection } from "@/components/git-spine";
import { Button } from "@/components/ui/button";
import { siteData } from "@/content/site-data";

/**
 * Student projects showcase. Hidden automatically in production while
 * siteData.projects is empty (TODO:).
 */
export function ProjectsSection() {
  if (siteData.projects.length === 0) return null;

  return (
    <GitSection
      id="projects"
      tone="light"
      branchLabel="git log --projects"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="font-display text-display font-semibold text-[var(--color-text)]">
            Projects
          </h2>
          <p className="mt-3 max-w-[34rem] text-base text-[var(--color-muted)]">
            Tools, experiments, and open-source builds shipped by chapter members.
          </p>
        </div>
        <Button href="/projects" variant="ghost-light">
          All projects
        </Button>
      </div>

      <ul className="mt-10 grid gap-6 md:grid-cols-2">
        {siteData.projects.map((project) => (
          <li
            key={project.id}
            className="group flex flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-text)]/15 bg-[var(--color-surface)]"
          >
            {project.image && (
              <div className="relative aspect-[16/10] overflow-hidden border-b border-[var(--color-text)]/15 bg-void">
                <Image
                  src={project.image.src}
                  alt={project.image.alt}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
            )}
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[var(--color-text)]">
                  {project.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
                  {project.summary}
                </p>
                <p className="mt-4 font-mono text-xs text-[var(--color-muted)]">
                  Builders: {project.builders.join(", ")}
                </p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-[var(--radius-card)] border border-[var(--color-text)]/15 bg-[var(--color-background)] px-2 py-0.5 font-mono text-[0.7rem] text-[var(--color-text)]"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--color-text)]/15 pt-4">
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--color-accent)] hover:underline"
                >
                  <span>Repository</span>
                  <ArrowUpRight size={15} aria-hidden />
                </a>
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    <span>Live preview</span>
                    <ArrowUpRight size={15} aria-hidden />
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </GitSection>
  );
}
