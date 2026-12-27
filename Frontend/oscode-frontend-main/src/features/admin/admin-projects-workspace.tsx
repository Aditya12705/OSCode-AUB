"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FolderKanban,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { getAllAdminEvents } from "@/lib/api/events";
import { getAllAdminUsers, type AdminUserEntry } from "@/lib/api/admin-users";
import type { OsCodeEvent } from "@/lib/api/event-types";
import {
  createAdminProject,
  deleteAdminProject,
  getAdminProjects,
  removeAdminProjectImage,
  updateAdminProject,
  uploadAdminProjectImage,
  type ProjectDto,
  type ProjectInput,
  type ProjectPage,
} from "@/lib/api/projects";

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
    if (error.status === 403) return "Admin access is required to manage projects.";
    if (error.status === 404) return "That project or event could not be found.";
    if (error.status === 413) return "The image must be 500 KB or smaller.";
    if (error.status === 502) return "The image storage could not be reached. Try again.";
    if (error.status === 400) return error.message || "Check the project fields and try again.";
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

type Draft = {
  title: string;
  description: string;
  githubUrl: string;
  liveDemoUrl: string;
  technologies: string;
  eventId: string;
  builtBy: string[];
};

function emptyDraft(eventId?: number): Draft {
  return {
    title: "",
    description: "",
    githubUrl: "",
    liveDemoUrl: "",
    technologies: "",
    eventId: eventId ? String(eventId) : "",
    builtBy: [],
  };
}

function draftFromProject(project: ProjectDto): Draft {
  return {
    title: project.title,
    description: project.description ?? "",
    githubUrl: project.githubUrl ?? "",
    liveDemoUrl: project.liveDemoUrl ?? "",
    technologies: project.technologies.join(", "),
    eventId: String(project.eventId),
    builtBy: project.builtBy.map((item) => item.id),
  };
}

function nullable(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function AdminProjectsWorkspace() {
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [pageInfo, setPageInfo] = useState<ProjectPage | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [events, setEvents] = useState<OsCodeEvent[]>([]);
  const [builders, setBuilders] = useState<AdminUserEntry[]>([]);
  const [builderSearch, setBuilderSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectDto | null>(null);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft());
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void getAdminProjects(pageIndex, 10)
      .then((result) => {
        if (!active) return;
        setProjects(result.content);
        setPageInfo(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active) setError(friendlyError(cause, "Projects could not be loaded."));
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
    void Promise.all([getAllAdminEvents(), getAllAdminUsers()])
      .then(([eventList, userList]) => {
        if (!active) return;
        setEvents(eventList);
        setBuilders(userList);
      })
      .catch(() => {
        // Existing selections remain usable if the option lists fail.
      });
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
    setDraft(emptyDraft(events[0]?.eventId));
    setImage(null);
    setImagePreview(null);
    setImageError(null);
    setBuilderSearch("");
    setMessage(null);
    setFormOpen(true);
  }

  function openEdit(project: ProjectDto) {
    setEditing(project);
    setDraft(draftFromProject(project));
    setImage(null);
    setImagePreview(project.imageUrl);
    setImageError(null);
    setBuilderSearch("");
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

  function toggleBuilder(userId: string) {
    setDraft((current) => ({
      ...current,
      builtBy: current.builtBy.includes(userId)
        ? current.builtBy.filter((id) => id !== userId)
        : [...current.builtBy, userId],
    }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.eventId) {
      setError("Choose an event for this project.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const payload: ProjectInput = {
        title: draft.title.trim(),
        description: nullable(draft.description),
        githubUrl: nullable(draft.githubUrl),
        liveDemoUrl: nullable(draft.liveDemoUrl),
        technologies: draft.technologies
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        eventId: Number(draft.eventId),
        builtBy: draft.builtBy,
      };
      const saved = editing
        ? await updateAdminProject(editing.id, payload)
        : await createAdminProject(payload);
      if (image) {
        await uploadAdminProjectImage(saved.id, image);
      }
      setFormOpen(false);
      setEditing(null);
      setImage(null);
      setImagePreview(null);
      setMessage(image ? "Project saved with the new image." : "Project saved.");
      reload();
    } catch (cause) {
      setError(friendlyError(cause, "The project could not be saved."));
    } finally {
      setBusy(false);
    }
  }

  async function removeProject(project: ProjectDto) {
    if (!window.confirm(`Delete "${project.title}"? This cannot be undone.`)) return;
    setRemovingId(project.id);
    setError(null);
    setMessage(null);
    try {
      await deleteAdminProject(project.id);
      setMessage("Project deleted.");
      if (projects.length === 1 && pageIndex > 0) setPageIndex((value) => value - 1);
      reload();
    } catch (cause) {
      setError(friendlyError(cause, "The project could not be deleted."));
    } finally {
      setRemovingId(null);
    }
  }

  async function removeImage(project: ProjectDto) {
    if (!window.confirm(`Remove the image for "${project.title}"?`)) return;
    setRemovingId(project.id);
    setError(null);
    try {
      await removeAdminProjectImage(project.id);
      if (editing?.id === project.id) {
        setEditing({ ...editing, imageUrl: null });
        setImage(null);
        setImagePreview(null);
      }
      setMessage("Project image removed.");
      reload();
    } catch (cause) {
      setError(friendlyError(cause, "The image could not be removed."));
    } finally {
      setRemovingId(null);
    }
  }

  const visibleBuilders = builders.filter((entry) => {
    const query = builderSearch.trim().toLowerCase();
    if (!query) return true;
    const haystack = `${entry.profile?.fullName ?? ""} ${entry.user.email}`.toLowerCase();
    return haystack.includes(query);
  });

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">
            Project showcase
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Project management
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink/60">
            Manage projects shown on the public projects page. Each project
            belongs to an existing event and can credit existing members.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={reload} disabled={loading} className={secondaryButton}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button type="button" onClick={openNew} className={primaryButton}>
            <Plus size={16} /> Add project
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
              {editing ? "Edit project" : "Add project"}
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
              Project title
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
                className={`${inputClass} min-h-28 py-3`}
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
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              Technologies
              <input
                className={inputClass}
                value={draft.technologies}
                onChange={(event) => setDraft((current) => ({ ...current, technologies: event.target.value }))}
                placeholder="Next.js, PostgreSQL, Tailwind"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              GitHub URL
              <input
                className={inputClass}
                type="url"
                value={draft.githubUrl}
                onChange={(event) => setDraft((current) => ({ ...current, githubUrl: event.target.value }))}
                placeholder="https://..."
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              Live demo URL
              <input
                className={inputClass}
                type="url"
                value={draft.liveDemoUrl}
                onChange={(event) => setDraft((current) => ({ ...current, liveDemoUrl: event.target.value }))}
                placeholder="https://..."
              />
            </label>
          </div>

          <div className="mt-5 border-t border-ink/8 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-ink/60">Builders</p>
                <p className="mt-1 text-xs text-ink/45">
                  Choose existing members who built this project.
                </p>
              </div>
              <label className="relative">
                <span className="sr-only">Search builders</span>
                <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink/40" />
                <input
                  className={`${inputClass} min-h-9 w-56 pl-8 text-xs`}
                  value={builderSearch}
                  onChange={(event) => setBuilderSearch(event.target.value)}
                  placeholder="Search members"
                />
              </label>
            </div>
            <div className="mt-3 grid max-h-52 gap-1 overflow-y-auto rounded-[var(--radius-card)] border border-ink/10 p-2 sm:grid-cols-2">
              {visibleBuilders.length === 0 ? (
                <p className="p-2 text-xs text-ink/50">No members match.</p>
              ) : (
                visibleBuilders.map((entry) => {
                  const checked = draft.builtBy.includes(entry.user.id);
                  return (
                    <label
                      key={entry.user.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-card)] px-2.5 py-2 text-xs ${
                        checked ? "bg-violet/10" : "hover:bg-ink/5"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBuilder(entry.user.id)}
                        className="size-4 accent-ink"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">
                          {entry.profile?.fullName || "No profile yet"}
                        </span>
                        <span className="block truncate text-ink/50">{entry.user.email}</span>
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-ink/8 pt-4">
            <p className="text-xs font-semibold text-ink/60">Project image</p>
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
            {busy ? "Saving..." : editing ? "Save changes" : "Add project"}
          </button>
        </form>
      )}

      <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)]">
        <div className="flex items-center justify-between border-b border-ink/8 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold">Projects</h3>
            <p className="text-xs text-ink/50">
              {pageInfo ? `${pageInfo.totalElements} total` : loading ? "Loading projects" : "No projects"}
            </p>
          </div>
          {loading && <LoaderCircle size={17} className="animate-spin text-ink/45" />}
        </div>

        {!loading && projects.length === 0 && !error ? (
          <div className="px-5 py-12 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-[var(--radius-card)] bg-violet/10 text-violet-deep">
              <FolderKanban size={20} />
            </span>
            <p className="mt-3 font-display text-xl font-bold">No projects yet</p>
            <p className="mt-1 text-sm text-ink/55">Add the first project to show it on the public projects page.</p>
          </div>
        ) : (
          <div className="grid gap-4 p-4 lg:grid-cols-2">
            {projects.map((project) => (
              <article key={project.id} className="flex flex-col rounded-[var(--radius-card)] border border-ink/10 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-card)] bg-violet/10 text-violet-deep">
                      {project.imageUrl ? (
                        <Image src={project.imageUrl} alt="" fill unoptimized className="object-cover" />
                      ) : (
                        <FolderKanban size={19} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold break-words">{project.title}</h3>
                      <p className="mt-0.5 text-xs text-ink/50">{project.eventName || `Event #${project.eventId}`}</p>
                    </div>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-ink/60">{project.description || "No description."}</p>
                {project.technologies.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.technologies.map((tech) => (
                      <span key={tech} className="rounded-full bg-violet/10 px-2.5 py-1 text-[0.65rem] font-semibold text-violet-deep">
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs text-ink/50">
                  Built by: {project.builtBy.map((item) => item.name || "Unnamed member").join(", ") || "—"}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-ink/8 pt-3">
                  <button type="button" onClick={() => openEdit(project)} disabled={removingId !== null} className={secondaryButton}>
                    <Pencil size={13} /> Edit
                  </button>
                  {project.imageUrl && (
                    <button type="button" onClick={() => void removeImage(project)} disabled={removingId !== null} className={secondaryButton}>
                      Remove image
                    </button>
                  )}
                  {project.githubUrl && (
                    <a href={project.githubUrl} target="_blank" rel="noreferrer" className={secondaryButton}>
                      Repo <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void removeProject(project)}
                    disabled={removingId !== null}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-coral hover:bg-coral/8 disabled:opacity-50"
                  >
                    {removingId === project.id ? <LoaderCircle size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    Delete
                  </button>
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
                aria-label="Previous project page"
                className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"
              >
                <ArrowLeft size={15} />
              </button>
              <button
                type="button"
                disabled={pageInfo.last || loading}
                onClick={() => { setLoading(true); setPageIndex((current) => current + 1); }}
                aria-label="Next project page"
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
