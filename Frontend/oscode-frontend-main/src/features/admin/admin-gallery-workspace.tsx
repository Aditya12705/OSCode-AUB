"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Images,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { getAllAdminEvents } from "@/lib/api/events";
import type { OsCodeEvent } from "@/lib/api/event-types";
import {
  createAdminGallery,
  deleteAdminGallery,
  getAdminGallery,
  removeAdminGalleryImage,
  updateAdminGallery,
  uploadAdminGalleryImage,
  type GalleryDto,
  type GalleryInput,
  type GalleryPage,
} from "@/lib/api/gallery";

const inputClass =
  "min-h-11 w-full rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15 disabled:opacity-60";
const primaryButton =
  "inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-[var(--color-text)] transition hover:bg-violet-deep disabled:opacity-50";
const secondaryButton =
  "inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/12 px-3.5 text-xs font-semibold transition hover:bg-ink/5";
const MAX_IMAGE_BYTES = 500 * 1024;

function friendlyError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Your session expired. Sign in again to continue.";
    if (error.status === 403) return "Admin access is required to manage the gallery.";
    if (error.status === 404) return "That gallery entry or event could not be found.";
    if (error.status === 413) return "The image must be 500 KB or smaller.";
    if (error.status === 502) return "The image storage could not be reached. Try again.";
    if (error.status === 400) return error.message || "Check the gallery fields and try again.";
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

type Draft = { title: string; description: string; eventId: string };

function draftFrom(item: GalleryDto): Draft {
  return {
    title: item.title,
    description: item.description ?? "",
    eventId: String(item.eventId),
  };
}

export function AdminGalleryWorkspace() {
  const [items, setItems] = useState<GalleryDto[]>([]);
  const [pageInfo, setPageInfo] = useState<GalleryPage | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [events, setEvents] = useState<OsCodeEvent[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GalleryDto | null>(null);
  const [draft, setDraft] = useState<Draft>({ title: "", description: "", eventId: "" });
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void getAdminGallery(pageIndex, 12)
      .then((result) => {
        if (!active) return;
        setItems(result.content);
        setPageInfo(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active) setError(friendlyError(cause, "Gallery entries could not be loaded."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pageIndex, reloadKey]);

  useEffect(() => {
    let active = true;
    void getAllAdminEvents()
      .then((result) => {
        if (active) setEvents(result);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  function reload() {
    setLoading(true);
    setError(null);
    setReloadKey((value) => value + 1);
  }

  function openNew() {
    setEditing(null);
    setDraft({ title: "", description: "", eventId: events[0] ? String(events[0].eventId) : "" });
    setImage(null);
    setImagePreview(null);
    setImageError(null);
    setMessage(null);
    setFormOpen(true);
  }

  function openEdit(item: GalleryDto) {
    setEditing(item);
    setDraft(draftFrom(item));
    setImage(null);
    setImagePreview(item.imageUrl);
    setImageError(null);
    setMessage(null);
    setFormOpen(true);
  }

  function chooseImage(file: File | null) {
    setImage(null);
    setImageError(null);
    if (!file) {
      setImagePreview(editing?.imageUrl ?? null);
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setImageError("Choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError("The image must be 500 KB or smaller.");
      return;
    }
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.eventId) {
      setError("Choose an event for this gallery entry.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const payload: GalleryInput = {
        title: draft.title.trim(),
        description: draft.description.trim() || null,
        eventId: Number(draft.eventId),
      };
      const saved = editing
        ? await updateAdminGallery(editing.id, payload)
        : await createAdminGallery(payload);
      if (image) {
        await uploadAdminGalleryImage(saved.id, image);
      }
      setFormOpen(false);
      setEditing(null);
      setImage(null);
      setImagePreview(null);
      setMessage(image ? "Gallery entry saved with the new image." : "Gallery entry saved.");
      reload();
    } catch (cause) {
      setError(friendlyError(cause, "The gallery entry could not be saved."));
    } finally {
      setBusy(false);
    }
  }

  async function removeEntry(item: GalleryDto) {
    if (!window.confirm(`Delete "${item.title}" from the gallery? This cannot be undone.`)) return;
    setRemovingId(item.id);
    setError(null);
    setMessage(null);
    try {
      await deleteAdminGallery(item.id);
      setMessage("Gallery entry deleted.");
      if (items.length === 1 && pageIndex > 0) setPageIndex((value) => value - 1);
      reload();
    } catch (cause) {
      setError(friendlyError(cause, "The gallery entry could not be deleted."));
    } finally {
      setRemovingId(null);
    }
  }

  async function removeImage(item: GalleryDto) {
    if (!window.confirm(`Remove the image for "${item.title}"?`)) return;
    setRemovingId(item.id);
    setError(null);
    try {
      await removeAdminGalleryImage(item.id);
      if (editing?.id === item.id) {
        setEditing({ ...editing, imageUrl: null });
        setImage(null);
        setImagePreview(null);
      }
      setMessage("Gallery image removed.");
      reload();
    } catch (cause) {
      setError(friendlyError(cause, "The image could not be removed."));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">
            Photo gallery
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Gallery management
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink/60">
            Upload chapter photos, caption them and link each one to an event.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={reload} disabled={loading} className={secondaryButton}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button type="button" onClick={openNew} className={primaryButton}>
            <Plus size={16} /> Add photo
          </button>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-[var(--radius-card)] border border-mint/35 bg-mint/10 p-3 text-sm">
          {message}
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={save}
          className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold">
              {editing ? "Edit gallery entry" : "Add gallery entry"}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={busy}
              className="text-sm font-semibold text-ink/55 hover:text-ink disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60 sm:col-span-2">
              Title
              <input
                className={inputClass}
                value={draft.title}
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                required
                maxLength={200}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60 sm:col-span-2">
              Description
              <textarea
                className={`${inputClass} min-h-24 py-3`}
                value={draft.description}
                onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                maxLength={20000}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              Event
              <select
                className={inputClass}
                value={draft.eventId}
                onChange={(event) => setDraft((current) => ({ ...current, eventId: event.target.value }))}
                required
              >
                <option value="">Choose an event</option>
                {events.map((item) => (
                  <option key={item.eventId} value={item.eventId}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-5 border-t border-ink/8 pt-4">
            <p className="text-xs font-semibold text-ink/60">Photo</p>
            <p className="mt-1 text-xs text-ink/45">JPEG, PNG or WebP, up to 500 KB.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {imagePreview && (
                <span className="relative block h-20 w-28 overflow-hidden rounded-[var(--radius-card)] bg-ink">
                  <Image src={imagePreview} alt="" fill unoptimized className="object-cover" />
                </span>
              )}
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-ink/12 px-3.5 text-xs font-semibold hover:bg-ink/5">
                <Upload size={14} />
                {imagePreview ? "Change image" : "Choose image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={busy}
                  onChange={(event) => chooseImage(event.target.files?.[0] ?? null)}
                />
              </label>
              {editing?.imageUrl && !image && (
                <button
                  type="button"
                  onClick={() => void removeImage(editing)}
                  disabled={busy || removingId !== null}
                  className="text-xs font-semibold text-coral underline disabled:opacity-50"
                >
                  Remove current image
                </button>
              )}
            </div>
            {imageError && (
              <p role="alert" className="mt-2 text-xs font-semibold text-coral">
                {imageError}
              </p>
            )}
          </div>

          <button type="submit" disabled={busy || Boolean(imageError)} className={`${primaryButton} mt-5`}>
            {busy && <LoaderCircle size={15} className="animate-spin" />}
            {busy ? "Saving..." : editing ? "Save changes" : "Add photo"}
          </button>
        </form>
      )}

      <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)]">
        <div className="flex items-center justify-between border-b border-ink/8 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold">Gallery</h3>
            <p className="text-xs text-ink/50">
              {pageInfo ? `${pageInfo.totalElements} photos` : loading ? "Loading gallery" : "No photos"}
            </p>
          </div>
          {loading && <LoaderCircle size={17} className="animate-spin text-ink/45" />}
        </div>

        {!loading && items.length === 0 && !error ? (
          <div className="px-5 py-12 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-[var(--radius-card)] bg-violet/10 text-violet-deep">
              <Images size={20} />
            </span>
            <p className="mt-3 font-display text-xl font-bold">No gallery photos yet</p>
            <p className="mt-1 text-sm text-ink/55">Upload the first photo for the public gallery.</p>
          </div>
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <article key={item.id} className="overflow-hidden rounded-[var(--radius-card)] border border-ink/10">
                <div className="relative aspect-[4/3] w-full bg-ink">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt="" fill unoptimized className="object-cover" />
                  ) : (
                    <span className="grid size-full place-items-center text-xs text-ink/45">No image</span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-display text-lg font-bold break-words">{item.title}</h3>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink/50">
                    <CalendarDays size={12} /> {item.eventName || `Event #${item.eventId}`}
                  </p>
                  {item.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-ink/60">{item.description}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-ink/8 pt-3">
                    <button type="button" onClick={() => openEdit(item)} disabled={removingId !== null} className={secondaryButton}>
                      <Pencil size={13} /> Edit
                    </button>
                    {item.imageUrl && (
                      <button type="button" onClick={() => void removeImage(item)} disabled={removingId !== null} className={secondaryButton}>
                        Remove image
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void removeEntry(item)}
                      disabled={removingId !== null}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-coral hover:bg-coral/8 disabled:opacity-50"
                    >
                      {removingId === item.id ? <LoaderCircle size={13} className="animate-spin" /> : <Trash2 size={13} />}
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {pageInfo && pageInfo.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-ink/8 px-5 py-4">
            <p className="text-xs text-ink/55">Page {pageInfo.page + 1} of {pageInfo.totalPages}</p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pageInfo.first || loading}
                onClick={() => { setLoading(true); setPageIndex((current) => Math.max(0, current - 1)); }}
                aria-label="Previous gallery page"
                className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"
              >
                <ArrowLeft size={15} />
              </button>
              <button
                type="button"
                disabled={pageInfo.last || loading}
                onClick={() => { setLoading(true); setPageIndex((current) => current + 1); }}
                aria-label="Next gallery page"
                className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"
              >
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
