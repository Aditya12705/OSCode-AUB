"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, FolderKanban, RotateCcw } from "lucide-react";
import { Footer } from "@/components/footer";
import { Flashlight } from "@/components/motion/flashlight";
import { InteractiveBackground } from "@/components/interactive-background";
import { getAllPublicProjects, type ProjectDto } from "@/lib/api/projects";

export function PublicProjectsPage() {
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    void getAllPublicProjects()
      .then((result) => {
        if (!active) return;
        setProjects(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Projects could not be loaded right now.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function retry() {
    setLoading(true);
    setError(null);
    setReloadKey((value) => value + 1);
  }

  return (
    <>
      <main id="main" className="mobile-light relative isolate overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]">
        <InteractiveBackground />
        <Flashlight className="z-0" />
        <div className="relative z-10 mx-auto max-w-[84rem] px-4 pt-28 pb-20 sm:px-10 sm:pt-32">
          <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--color-border)] pb-7">
            <div>
              <p className="text-sm font-medium text-[var(--color-accent)]">Projects</p>
              <h1
                className="mt-3 max-w-[14ch] text-[clamp(3rem,2rem+4.5vw,6rem)] leading-[0.9] font-light text-[var(--color-text)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Things we build together.
              </h1>
            </div>
            <p className="max-w-[24rem] text-sm leading-relaxed text-[var(--color-muted)]">
              Student projects built at OSCode, with the people and tools behind
              them.
            </p>
          </header>

          {loading && (
            <div role="status" className="mt-10 grid gap-5 lg:grid-cols-2">
              {[0, 1].map((index) => (
                <div key={index} className="animate-pulse rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                  <div className="aspect-[16/9] rounded-[1.25rem] bg-[var(--color-accent-soft)]" />
                  <div className="mt-5 h-6 w-2/3 rounded bg-[var(--color-accent-soft)]" />
                  <div className="mt-3 h-4 w-full rounded bg-[var(--color-accent-soft)]" />
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <div role="alert" className="mt-10 rounded-[2rem] border border-[var(--color-accent)]/35 bg-[var(--color-surface)] p-6 sm:p-8">
              <h2 className="text-3xl font-light text-[var(--color-text)]" style={{ fontFamily: "var(--font-serif)" }}>
                Projects could not be loaded.
              </h2>
              <p className="mt-3 text-sm text-[var(--color-muted)]">{error}</p>
              <button
                type="button"
                onClick={retry}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-text)] px-5 text-sm font-semibold text-[var(--color-background)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
              >
                <RotateCcw size={14} /> Try again
              </button>
            </div>
          )}

          {!loading && !error && projects.length === 0 && (
            <div className="mt-10 rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-5 py-12 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-[var(--radius-card)] bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
                <FolderKanban size={24} />
              </span>
              <h2 className="mt-5 text-3xl font-light text-[var(--color-text)]" style={{ fontFamily: "var(--font-serif)" }}>
                Projects coming soon.
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--color-muted)]">
                The chapter is building its first showcase. Join us and bring an
                idea to life.
              </p>
              <Link
                href="/join"
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-text)] px-5 text-sm font-semibold text-[var(--color-background)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
              >
                Join OSCode <ArrowUpRight size={15} />
              </Link>
            </div>
          )}

          {!loading && !error && projects.length > 0 && (
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              {projects.map((project, index) => {
                const accent = ["var(--color-accent)", "var(--color-accent)", "var(--color-accent)", "var(--color-accent)"][index % 4];
                return (
                  <article
                    key={project.id}
                    className="overflow-hidden rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)]/95 shadow-[0_22px_60px_color-mix(in_srgb, var(--color-background)_40%,transparent)]"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--color-background)]">
                      {project.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={project.imageUrl}
                          alt={`${project.title} project image`}
                          className="size-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div
                          className="grid size-full place-items-center"
                          style={{
                            background: `radial-gradient(circle at 30% 20%, color-mix(in srgb, ${accent} 28%, transparent), var(--color-surface) 65%)`,
                          }}
                        >
                          <FolderKanban size={42} style={{ color: accent }} aria-hidden />
                        </div>
                      )}
                    </div>
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
                        {project.eventName && (
                          <span
                            className="rounded-full px-2.5 py-1"
                            style={{ backgroundColor: `color-mix(in srgb, ${accent} 16%, transparent)`, color: accent }}
                          >
                            {project.eventName}
                          </span>
                        )}
                      </div>
                      <h2
                        className="mt-3 text-[clamp(1.6rem,1.2rem+1.2vw,2.4rem)] leading-[1.05] font-light text-[var(--color-text)]"
                        style={{ fontFamily: "var(--font-serif)" }}
                      >
                        {project.title}
                      </h2>
                      {project.description && (
                        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--color-muted)]">
                          {project.description}
                        </p>
                      )}
                      {project.technologies.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {project.technologies.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-full border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text)]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                      {project.builtBy.length > 0 && (
                        <p className="mt-4 text-xs text-[var(--color-muted)]">
                          Built by{" "}
                          {project.builtBy.map((person) => person.name || "OSCode member").join(", ")}
                        </p>
                      )}
                      <div className="mt-5 flex flex-wrap gap-4 border-t border-[var(--color-border)] pt-4 text-sm">
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)]"
                          >
                            GitHub <ExternalLink size={14} />
                          </a>
                        )}
                        {project.liveDemoUrl && (
                          <a
                            href={project.liveDemoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)]"
                          >
                            Live demo <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
