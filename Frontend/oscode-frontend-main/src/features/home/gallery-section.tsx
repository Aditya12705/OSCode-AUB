"use client";

import Image from "next/image";
import { useState } from "react";
import { X } from "lucide-react";
import { GitSection } from "@/components/git-spine";
import { siteData, type GalleryPhoto } from "@/content/site-data";

/**
 * Chapter photo wall + lightbox.
 * Hidden automatically in production while siteData.gallery is empty (TODO:).
 */
export function GallerySection() {
  const [selected, setSelected] = useState<GalleryPhoto | null>(null);

  if (siteData.gallery.length === 0) return null;

  return (
    <GitSection
      id="gallery"
      tone="light"
      branchLabel="git log --stat --photos"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="font-display text-display font-semibold text-[var(--color-text)]">
            Gallery
          </h2>
          <p className="mt-3 max-w-[34rem] text-base text-[var(--color-muted)]">
            Moments from workshops, hackathons, and campus sessions.
          </p>
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {siteData.gallery.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setSelected(photo)}
            className="group relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-text)]/15 bg-void text-left"
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            {photo.caption && (
              <span className="absolute inset-x-0 bottom-0 border-t border-hairline-dark bg-void/85 px-3 py-2 font-mono text-xs text-paper">
                {photo.caption}
              </span>
            )}
          </button>
        ))}
      </div>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.alt}
          className="fixed inset-0 z-50 grid place-items-center bg-void/95 p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={() => setSelected(null)}
            aria-label="Close photo"
            className="fixed top-4 right-4 grid size-11 place-items-center rounded-full border border-hairline-dark bg-surface text-paper hover:border-cyan"
          >
            <X size={20} />
          </button>
          <div className="max-w-4xl">
            <Image
              src={selected.src}
              alt={selected.alt}
              width={selected.width}
              height={selected.height}
              className="max-h-[78dvh] w-auto rounded-[var(--radius-card)] border border-hairline-dark object-contain"
            />
            {(selected.caption || selected.date) && (
              <p className="mt-3 font-mono text-xs text-muted-dark">
                {[selected.caption, selected.date].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>
      )}
    </GitSection>
  );
}
