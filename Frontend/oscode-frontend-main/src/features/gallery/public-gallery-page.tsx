"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Images, RotateCcw } from "lucide-react";
import { Footer } from "@/components/footer";
import { Flashlight } from "@/components/motion/flashlight";
import { InteractiveBackground } from "@/components/interactive-background";
import { getAllPublicGallery, type GalleryDto } from "@/lib/api/gallery";

export function PublicGalleryPage() {
  const [items, setItems] = useState<GalleryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    void getAllPublicGallery()
      .then((result) => {
        if (!active) return;
        setItems(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Gallery could not be loaded right now.");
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
              <p className="text-sm font-medium text-[var(--color-accent)]">Gallery</p>
              <h1
                className="mt-3 max-w-[14ch] text-[clamp(3rem,2rem+4.5vw,6rem)] leading-[0.9] font-light text-[var(--color-text)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Moments from the chapter.
              </h1>
            </div>
            <p className="max-w-[24rem] text-sm leading-relaxed text-[var(--color-muted)]">
              Workshops, build nights and the people who showed up for them.
            </p>
          </header>

          {loading && (
            <div role="status" className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div key={index} className="animate-pulse overflow-hidden rounded-[1.5rem] border border-[var(--color-border)] bg-[var(--color-surface)]">
                  <div className="aspect-[4/3] bg-[var(--color-accent-soft)]" />
                  <div className="p-4">
                    <div className="h-4 w-2/3 rounded bg-[var(--color-accent-soft)]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <div role="alert" className="mt-10 rounded-[2rem] border border-[var(--color-accent)]/35 bg-[var(--color-surface)] p-6 sm:p-8">
              <h2 className="text-3xl font-light" style={{ fontFamily: "var(--font-serif)" }}>
                Gallery could not be loaded.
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

          {!loading && !error && items.length === 0 && (
            <div className="mt-10 rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-5 py-12 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-[var(--radius-card)] bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
                <Images size={24} />
              </span>
              <h2 className="mt-5 text-3xl font-light" style={{ fontFamily: "var(--font-serif)" }}>
                Photos coming soon.
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--color-muted)]">
                Moments from upcoming sessions will appear here.
              </p>
              <Link
                href="/events"
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-text)] px-5 text-sm font-semibold text-[var(--color-background)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
              >
                Explore events <ArrowUpRight size={15} />
              </Link>
            </div>
          )}

          {!loading && !error && items.length > 0 && (
            <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3">
              {items.map((item, index) => (
                <article
                  key={item.id}
                  className="group overflow-hidden rounded-[1.5rem] border border-[var(--color-border)] bg-[var(--color-surface)]/95 shadow-[0_18px_45px_color-mix(in_srgb, var(--color-background)_40%,transparent)] transition-transform duration-300 hover:-translate-y-1"
                  style={{ ["--accent" as string]: ["var(--color-accent)", "var(--color-accent)", "var(--color-accent)", "var(--color-accent)"][index % 4] }}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--color-background)]">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <span className="grid size-full place-items-center bg-[var(--color-raised)]/[0.03] text-[var(--color-muted)]">
                        <Images size={28} />
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 sm:p-4">
                    <h2
                      className="text-[clamp(1.05rem,0.95rem+0.4vw,1.3rem)] leading-tight font-light text-[var(--color-text)]"
                      style={{ fontFamily: "var(--font-serif)" }}
                    >
                      {item.title}
                    </h2>
                    {item.eventName && (
                      <p className="mt-1.5 text-xs text-[var(--color-muted)]">{item.eventName}</p>
                    )}
                    {item.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--color-muted)]">
                        {item.description}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
