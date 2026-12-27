"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  CalendarDays,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  Images,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  demoAnnouncements,
  demoGalleryPhotos,
  demoProjects,
  demoTeamEntries,
  type DemoAnnouncement,
  type DemoGalleryPhoto,
  type DemoProject,
  type DemoTeamEntry,
} from "@/lib/admin-content-demo";

const inputClass =
  "min-h-11 w-full rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15";

const primaryButton =
  "inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-[var(--color-text)] transition hover:bg-violet-deep disabled:opacity-50";

const secondaryButton =
  "inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/12 px-3.5 text-xs font-semibold transition hover:bg-ink/5";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`grid gap-1.5 text-xs font-semibold text-ink/60 ${className}`}>
      {label}
      {children}
    </label>
  );
}

function DemoBanner() {
  return (
    <p className="rounded-[var(--radius-card)] border border-violet/25 bg-violet/8 px-4 py-3 text-sm text-violet-deep">
      Demo preview · local mock data only · changes disappear on refresh.
    </p>
  );
}

function ModuleHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">
          {eyebrow}
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink/60">{description}</p>
      </div>
      {action}
    </section>
  );
}

function ConfirmButton({
  label,
  message,
  onConfirm,
}: {
  label: string;
  message: string;
  onConfirm: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        if (window.confirm(message)) onConfirm();
      }}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-coral hover:bg-coral/8"
    >
      <Trash2 size={13} aria-hidden /> {label}
    </button>
  );
}

function PhotoPicker({
  label,
  onChange,
}: {
  label: string;
  onChange: (url: string | undefined) => void;
}) {
  return (
    <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-ink/12 px-3.5 text-xs font-semibold transition hover:bg-ink/5">
      <Upload size={14} aria-hidden />
      {label}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          onChange(file ? URL.createObjectURL(file) : undefined);
          event.target.value = "";
        }}
      />
    </label>
  );
}

/* ───────────────────────── Team ───────────────────────── */

function TeamDemo() {
  const [entries, setEntries] = useState<DemoTeamEntry[]>(() =>
    demoTeamEntries.map((entry) => ({ ...entry })),
  );
  const [editing, setEditing] = useState<DemoTeamEntry | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<DemoTeamEntry>(() => ({
    id: "",
    name: "",
    role: "",
    kind: "member",
  }));

  function openNew() {
    setEditing(null);
    setDraft({ id: "", name: "", role: "", kind: "member" });
    setFormOpen(true);
  }

  function openEdit(entry: DemoTeamEntry) {
    setEditing(entry);
    setDraft({ ...entry });
    setFormOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim() || !draft.role.trim()) return;
    const value = {
      ...draft,
      id: editing?.id ?? `demo-team-${Date.now()}`,
      name: draft.name.trim(),
      role: draft.role.trim(),
    };
    setEntries((current) =>
      editing
        ? current.map((item) => (item.id === editing.id ? value : item))
        : [...current, value],
    );
    setFormOpen(false);
    setEditing(null);
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Demo workspace"
        title="Team management"
        description="Preview how team members, the faculty coordinator and faculty advisor will be managed on the public team page."
        action={
          <button type="button" onClick={openNew} className={primaryButton}>
            <Plus size={16} aria-hidden /> Add member
          </button>
        }
      />
      <DemoBanner />

      {formOpen && (
        <form
          onSubmit={save}
          className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold">
              {editing ? "Edit team entry" : "Add team entry"}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-sm font-semibold text-ink/55 hover:text-ink"
            >
              Cancel
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input
                className={inputClass}
                value={draft.name}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, name: event.target.value }))
                }
                required
                placeholder="Person's full name"
              />
            </Field>
            <Field label="Role">
              <input
                className={inputClass}
                value={draft.role}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, role: event.target.value }))
                }
                required
                placeholder="e.g. Chapter lead"
              />
            </Field>
            <Field label="Entry type">
              <select
                className={inputClass}
                value={draft.kind}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    kind: event.target.value as DemoTeamEntry["kind"],
                  }))
                }
              >
                <option value="member">Team member</option>
                <option value="coordinator">Faculty coordinator</option>
                <option value="advisor">Faculty advisor</option>
              </select>
            </Field>
            <Field label="GitHub link">
              <input
                className={inputClass}
                value={draft.github ?? ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    github: event.target.value || undefined,
                  }))
                }
                placeholder="https://..."
              />
            </Field>
            <Field label="LinkedIn link">
              <input
                className={inputClass}
                value={draft.linkedin ?? ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    linkedin: event.target.value || undefined,
                  }))
                }
                placeholder="https://..."
              />
            </Field>
            <Field label="Instagram link">
              <input
                className={inputClass}
                value={draft.instagram ?? ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    instagram: event.target.value || undefined,
                  }))
                }
                placeholder="https://..."
              />
            </Field>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <PhotoPicker
                label={draft.photoUrl ? "Change photo" : "Upload photo"}
                onChange={(url) =>
                  setDraft((current) => ({ ...current, photoUrl: url }))
                }
              />
              {draft.photoUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({ ...current, photoUrl: undefined }))
                  }
                  className="text-xs font-semibold text-coral underline"
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>
          <button type="submit" className={`${primaryButton} mt-5`}>
            {editing ? "Save changes" : "Add member"}
          </button>
        </form>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {entries.map((entry) => (
          <article
            key={entry.id}
            className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-4 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)]"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-card)] bg-mint/15 font-display text-sm font-bold text-ink">
                {entry.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={entry.photoUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  initials(entry.name)
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg font-bold">
                  {entry.name}
                </p>
                <p className="mt-0.5 text-sm text-ink/60">{entry.role}</p>
                <span className="mt-2 inline-flex rounded-full bg-violet/10 px-2.5 py-1 text-[0.65rem] font-semibold text-violet-deep">
                  {entry.kind === "member"
                    ? "Team member"
                    : entry.kind === "coordinator"
                      ? "Faculty coordinator"
                      : "Faculty advisor"}
                </span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-ink/8 pt-3">
              <span className="text-xs text-ink/50">
                {[entry.github, entry.linkedin, entry.instagram].filter(Boolean).length}{" "}
                social links
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(entry)}
                  className={secondaryButton}
                >
                  <Pencil size={13} aria-hidden /> Edit
                </button>
                <ConfirmButton
                  label="Delete"
                  message={`Delete ${entry.name} from the demo team?`}
                  onConfirm={() =>
                    setEntries((current) =>
                      current.filter((item) => item.id !== entry.id),
                    )
                  }
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Projects ───────────────────────── */

function ProjectsDemo() {
  const [projects, setProjects] = useState<DemoProject[]>(() =>
    demoProjects.map((project) => ({ ...project })),
  );
  const [editing, setEditing] = useState<DemoProject | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<DemoProject>(() => ({
    id: "",
    title: "",
    summary: "",
    builders: "",
    stack: "",
    repoUrl: "",
  }));

  function openNew() {
    setEditing(null);
    setDraft({ id: "", title: "", summary: "", builders: "", stack: "", repoUrl: "" });
    setFormOpen(true);
  }

  function openEdit(project: DemoProject) {
    setEditing(project);
    setDraft({ ...project });
    setFormOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim()) return;
    const value = {
      ...draft,
      id: editing?.id ?? `demo-project-${Date.now()}`,
      title: draft.title.trim(),
      summary: draft.summary.trim(),
      builders: draft.builders.trim(),
      stack: draft.stack.trim(),
      repoUrl: draft.repoUrl.trim(),
    };
    setProjects((current) =>
      editing
        ? current.map((item) => (item.id === editing.id ? value : item))
        : [...current, value],
    );
    setFormOpen(false);
    setEditing(null);
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Demo workspace"
        title="Project management"
        description="Preview how student projects, builders, stack and links will be managed for the public projects page."
        action={
          <button type="button" onClick={openNew} className={primaryButton}>
            <Plus size={16} aria-hidden /> Add project
          </button>
        }
      />
      <DemoBanner />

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
              className="text-sm font-semibold text-ink/55 hover:text-ink"
            >
              Cancel
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Project title" className="sm:col-span-2">
              <input
                className={inputClass}
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, title: event.target.value }))
                }
                required
                placeholder="Project name"
              />
            </Field>
            <Field label="Summary" className="sm:col-span-2">
              <textarea
                className={`${inputClass} min-h-24 py-3`}
                value={draft.summary}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, summary: event.target.value }))
                }
                placeholder="What does the project do?"
              />
            </Field>
            <Field label="Builders">
              <input
                className={inputClass}
                value={draft.builders}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, builders: event.target.value }))
                }
                placeholder="Comma-separated names"
              />
            </Field>
            <Field label="Stack">
              <input
                className={inputClass}
                value={draft.stack}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, stack: event.target.value }))
                }
                placeholder="React, Node.js"
              />
            </Field>
            <Field label="Repository URL">
              <input
                className={inputClass}
                value={draft.repoUrl}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, repoUrl: event.target.value }))
                }
                placeholder="https://..."
              />
            </Field>
            <Field label="Live URL (optional)">
              <input
                className={inputClass}
                value={draft.liveUrl ?? ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    liveUrl: event.target.value || undefined,
                  }))
                }
                placeholder="https://..."
              />
            </Field>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <PhotoPicker
                label={draft.imageUrl ? "Change image" : "Upload image"}
                onChange={(url) =>
                  setDraft((current) => ({ ...current, imageUrl: url }))
                }
              />
              {draft.imageUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({ ...current, imageUrl: undefined }))
                  }
                  className="text-xs font-semibold text-coral underline"
                >
                  Remove image
                </button>
              )}
            </div>
          </div>
          <button type="submit" className={`${primaryButton} mt-5`}>
            {editing ? "Save changes" : "Add project"}
          </button>
        </form>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {projects.map((project) => (
          <article
            key={project.id}
            className="flex flex-col rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-card)] bg-violet/10 text-violet-deep">
                  <FolderKanban size={18} aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold break-words">
                    {project.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink/50">
                    {project.stack || "No stack listed"}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(project)}
                  className={secondaryButton}
                >
                  <Pencil size={13} aria-hidden /> Edit
                </button>
                <ConfirmButton
                  label="Delete"
                  message={`Delete ${project.title} from the demo projects?`}
                  onConfirm={() =>
                    setProjects((current) =>
                      current.filter((item) => item.id !== project.id),
                    )
                  }
                />
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink/60">
              {project.summary || "No summary yet."}
            </p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-ink/8 pt-3 text-xs text-ink/55">
              <span>Builders: {project.builders || "—"}</span>
              <span className="flex gap-3">
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-violet-deep hover:underline"
                  >
                    Repo <ExternalLink size={12} aria-hidden />
                  </a>
                )}
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-violet-deep hover:underline"
                  >
                    Live <ExternalLink size={12} aria-hidden />
                  </a>
                )}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Gallery ───────────────────────── */

function GalleryDemo() {
  const [photos, setPhotos] = useState<DemoGalleryPhoto[]>(() =>
    demoGalleryPhotos.map((photo) => ({ ...photo })),
  );
  const [editing, setEditing] = useState<DemoGalleryPhoto | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<DemoGalleryPhoto>(() => ({
    id: "",
    caption: "",
    date: new Date().toISOString().slice(0, 10),
    color: "var(--color-surface)",
  }));

  function openNew() {
    setEditing(null);
    setDraft({
      id: "",
      caption: "",
      date: new Date().toISOString().slice(0, 10),
      color: "var(--color-surface)",
    });
    setFormOpen(true);
  }

  function openEdit(photo: DemoGalleryPhoto) {
    setEditing(photo);
    setDraft({ ...photo });
    setFormOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.caption.trim()) return;
    const value = {
      ...draft,
      id: editing?.id ?? `demo-photo-${Date.now()}`,
      caption: draft.caption.trim(),
    };
    setPhotos((current) =>
      editing
        ? current.map((item) => (item.id === editing.id ? value : item))
        : [...current, value],
    );
    setFormOpen(false);
    setEditing(null);
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Demo workspace"
        title="Gallery management"
        description="Preview uploading, captioning and organising chapter photos for the public gallery page."
        action={
          <button type="button" onClick={openNew} className={primaryButton}>
            <Plus size={16} aria-hidden /> Add photo
          </button>
        }
      />
      <DemoBanner />

      {formOpen && (
        <form
          onSubmit={save}
          className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold">
              {editing ? "Edit photo" : "Add photo"}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-sm font-semibold text-ink/55 hover:text-ink"
            >
              Cancel
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Caption" className="sm:col-span-2">
              <input
                className={inputClass}
                value={draft.caption}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, caption: event.target.value }))
                }
                required
                placeholder="What is happening in this photo?"
              />
            </Field>
            <Field label="Date">
              <input
                type="date"
                className={inputClass}
                value={draft.date}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, date: event.target.value }))
                }
                required
              />
            </Field>
            <div className="flex flex-wrap items-end gap-3">
              <PhotoPicker
                label={draft.imageUrl ? "Change image" : "Upload image"}
                onChange={(url) =>
                  setDraft((current) => ({ ...current, imageUrl: url }))
                }
              />
              {draft.imageUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({ ...current, imageUrl: undefined }))
                  }
                  className="text-xs font-semibold text-coral underline"
                >
                  Remove image
                </button>
              )}
            </div>
          </div>
          <button type="submit" className={`${primaryButton} mt-5`}>
            {editing ? "Save changes" : "Add photo"}
          </button>
        </form>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {photos.map((photo) => (
          <article
            key={photo.id}
            className="overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)]"
          >
            <div
              className="aspect-[4/3] w-full"
              style={{
                backgroundColor: photo.color,
                backgroundImage: photo.imageUrl
                  ? `url(${photo.imageUrl})`
                  : "linear-gradient(135deg, color-mix(in srgb, var(--color-text) 12%, transparent), transparent)",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
            <div className="p-3.5">
              <p className="line-clamp-2 text-sm font-bold">{photo.caption}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink/50">
                <CalendarDays size={12} aria-hidden /> {photo.date}
              </p>
              <div className="mt-3 flex items-center justify-between gap-1 border-t border-ink/8 pt-2.5">
                <button
                  type="button"
                  onClick={() => openEdit(photo)}
                  className={secondaryButton}
                >
                  <Pencil size={13} aria-hidden /> Edit
                </button>
                <ConfirmButton
                  label="Delete"
                  message={`Delete "${photo.caption}" from the demo gallery?`}
                  onConfirm={() =>
                    setPhotos((current) =>
                      current.filter((item) => item.id !== photo.id),
                    )
                  }
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Announcements ───────────────────────── */

function AnnouncementsDemo() {
  const [items, setItems] = useState<DemoAnnouncement[]>(() =>
    demoAnnouncements.map((item) => ({ ...item })),
  );
  const [editing, setEditing] = useState<DemoAnnouncement | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<DemoAnnouncement>(() => ({
    id: "",
    title: "",
    body: "",
    status: "DRAFT",
    pinned: false,
    date: new Date().toISOString().slice(0, 10),
  }));

  function openNew() {
    setEditing(null);
    setDraft({
      id: "",
      title: "",
      body: "",
      status: "DRAFT",
      pinned: false,
      date: new Date().toISOString().slice(0, 10),
    });
    setFormOpen(true);
  }

  function openEdit(item: DemoAnnouncement) {
    setEditing(item);
    setDraft({ ...item });
    setFormOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.body.trim()) return;
    const value = {
      ...draft,
      id: editing?.id ?? `demo-announcement-${Date.now()}`,
      title: draft.title.trim(),
      body: draft.body.trim(),
    };
    setItems((current) =>
      editing
        ? current.map((item) => (item.id === editing.id ? value : item))
        : [value, ...current],
    );
    setFormOpen(false);
    setEditing(null);
  }

  function toggleStatus(id: string) {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, status: item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" }
          : item,
      ),
    );
  }

  function togglePin(id: string) {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item,
      ),
    );
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Demo workspace"
        title="Announcements"
        description="Preview drafting, publishing and pinning chapter notices for the community."
        action={
          <button type="button" onClick={openNew} className={primaryButton}>
            <Plus size={16} aria-hidden /> New announcement
          </button>
        }
      />
      <DemoBanner />

      {formOpen && (
        <form
          onSubmit={save}
          className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold">
              {editing ? "Edit announcement" : "New announcement"}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-sm font-semibold text-ink/55 hover:text-ink"
            >
              Cancel
            </button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Title" className="sm:col-span-2">
              <input
                className={inputClass}
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, title: event.target.value }))
                }
                required
                placeholder="Announcement title"
              />
            </Field>
            <Field label="Message" className="sm:col-span-2">
              <textarea
                className={`${inputClass} min-h-28 py-3`}
                value={draft.body}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, body: event.target.value }))
                }
                required
                placeholder="Write the announcement"
              />
            </Field>
            <Field label="Status">
              <select
                className={inputClass}
                value={draft.status}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    status: event.target.value as DemoAnnouncement["status"],
                  }))
                }
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </Field>
            <Field label="Date">
              <input
                type="date"
                className={inputClass}
                value={draft.date}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, date: event.target.value }))
                }
              />
            </Field>
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
              <input
                type="checkbox"
                checked={draft.pinned}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    pinned: event.target.checked,
                  }))
                }
              />
              Pin this announcement
            </label>
          </div>
          <button type="submit" className={`${primaryButton} mt-5`}>
            {editing ? "Save changes" : "Create announcement"}
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-[var(--color-raised)] p-10 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-[var(--radius-card)] bg-violet/10 text-violet-deep">
            <Megaphone size={20} aria-hidden />
          </span>
          <h3 className="mt-4 font-display text-xl font-bold">
            No announcements yet
          </h3>
          <p className="mt-2 text-sm text-ink/55">
            Create a demo announcement to preview drafting and publishing.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-card)] bg-violet/10 text-violet-deep">
                    {item.pinned ? (
                      <Pin size={17} aria-hidden />
                    ) : (
                      <Megaphone size={17} aria-hidden />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold break-words">
                      {item.title}
                    </h3>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink/50">
                      <span>{item.date}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                          item.status === "PUBLISHED"
                            ? "bg-mint/15 text-ink"
                            : "bg-ink/8 text-ink/60"
                        }`}
                      >
                        {item.status === "PUBLISHED" ? "Published" : "Draft"}
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet/10 px-2 py-0.5 font-semibold text-violet-deep">
                          <Pin size={10} aria-hidden /> Pinned
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleStatus(item.id)}
                    className={secondaryButton}
                  >
                    {item.status === "PUBLISHED" ? (
                      <EyeOff size={13} aria-hidden />
                    ) : (
                      <Eye size={13} aria-hidden />
                    )}
                    {item.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePin(item.id)}
                    className={secondaryButton}
                  >
                    <Pin size={13} aria-hidden /> {item.pinned ? "Unpin" : "Pin"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className={secondaryButton}
                  >
                    <Pencil size={13} aria-hidden /> Edit
                  </button>
                  <ConfirmButton
                    label="Delete"
                    message={`Delete "${item.title}" from the demo announcements?`}
                    onConfirm={() =>
                      setItems((current) =>
                        current.filter((entry) => entry.id !== item.id),
                      )
                    }
                  />
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink/60">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

const MODULE_ICONS: Record<string, ReactNode> = {
  team: <Users size={17} aria-hidden />,
  projects: <FolderKanban size={17} aria-hidden />,
  gallery: <Images size={17} aria-hidden />,
  announcements: <Megaphone size={17} aria-hidden />,
};

export function AdminDemoModule({ module }: { module: string }) {
  if (!MODULE_ICONS[module]) return null;
  if (module === "team") return <TeamDemo />;
  if (module === "projects") return <ProjectsDemo />;
  if (module === "gallery") return <GalleryDemo />;
  if (module === "announcements") return <AnnouncementsDemo />;
  return null;
}
