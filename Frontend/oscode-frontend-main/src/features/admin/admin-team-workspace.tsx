"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import {
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { ApiError } from "@/lib/api/client";
import {
  createAdminTeamMember,
  deleteAdminTeamMember,
  getAdminTeamMembers,
  removeAdminTeamMemberImage,
  updateAdminTeamMember,
  uploadAdminTeamMemberImage,
  type TeamMemberDto,
  type TeamMemberInput,
} from "@/lib/api/team";

const inputClass =
  "min-h-11 w-full rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15 disabled:opacity-60";

const primaryButton =
  "inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-[var(--color-text)] transition hover:bg-violet-deep disabled:opacity-50";

const secondaryButton =
  "inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/12 px-3.5 text-xs font-semibold transition hover:bg-ink/5";

const MAX_IMAGE_BYTES = 500 * 1024;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function friendlyError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Your session expired. Sign in again to continue.";
    if (error.status === 403) return "Admin access is required to manage the team.";
    if (error.status === 404) return "That team member could not be found.";
    if (error.status === 413) return "The image must be 500 KB or smaller.";
    if (error.status === 502) return "The image storage could not be reached. Try again.";
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

function emptyDraft(): TeamMemberInput {
  return {
    name: "",
    position: "",
    department: "",
    bio: "",
    linkedinUrl: "",
    githubUrl: "",
    email: "",
    displayOrder: 0,
  };
}

function draftFromMember(member: TeamMemberDto): TeamMemberInput {
  return {
    name: member.name,
    position: member.position,
    department: member.department,
    bio: member.bio ?? "",
    linkedinUrl: member.linkedinUrl ?? "",
    githubUrl: member.githubUrl ?? "",
    email: member.email ?? "",
    displayOrder: member.displayOrder,
  };
}

function nullable(value?: string | null): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
}

export function AdminTeamWorkspace() {
  const [members, setMembers] = useState<TeamMemberDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMemberDto | null>(null);
  const [draft, setDraft] = useState<TeamMemberInput>(() => emptyDraft());
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void getAdminTeamMembers()
      .then((result) => {
        if (!active) return;
        setMembers(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active) setError(friendlyError(cause, "The team could not be loaded."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function reload() {
    setLoading(true);
    setError(null);
    setReloadKey((value) => value + 1);
  }

  function openNew() {
    setEditing(null);
    setDraft(emptyDraft());
    setImage(null);
    setImagePreview(null);
    setImageError(null);
    setMessage(null);
    setFormOpen(true);
  }

  function openEdit(member: TeamMemberDto) {
    setEditing(member);
    setDraft(draftFromMember(member));
    setImage(null);
    setImagePreview(member.imageUrl);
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
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const payload: TeamMemberInput = {
        name: draft.name.trim(),
        position: draft.position.trim(),
        department: draft.department.trim(),
        bio: nullable(draft.bio),
        linkedinUrl: nullable(draft.linkedinUrl),
        githubUrl: nullable(draft.githubUrl),
        email: nullable(draft.email),
        displayOrder: Number(draft.displayOrder) || 0,
      };
      const saved = editing
        ? await updateAdminTeamMember(editing.id, payload)
        : await createAdminTeamMember(payload);
      if (image) {
        await uploadAdminTeamMemberImage(saved.id, image);
      }
      setFormOpen(false);
      setEditing(null);
      setImage(null);
      setImagePreview(null);
      setMessage(image ? "Team member saved with the new image." : "Team member saved.");
      reload();
    } catch (cause) {
      setError(friendlyError(cause, "The team member could not be saved."));
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(member: TeamMemberDto) {
    if (!window.confirm(`Delete ${member.name} from the team?`)) return;
    setRemovingId(member.id);
    setError(null);
    setMessage(null);
    try {
      await deleteAdminTeamMember(member.id);
      setMessage(`${member.name} was removed from the team.`);
      reload();
    } catch (cause) {
      setError(friendlyError(cause, "The team member could not be deleted."));
    } finally {
      setRemovingId(null);
    }
  }

  async function removeImage(member: TeamMemberDto) {
    if (!window.confirm(`Remove the image for ${member.name}?`)) return;
    setRemovingId(member.id);
    setError(null);
    try {
      await removeAdminTeamMemberImage(member.id);
      if (editing?.id === member.id) {
        setEditing({ ...editing, imageUrl: null });
        setImage(null);
        setImagePreview(null);
      }
      setMessage("Team member image removed.");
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
            Team directory
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Team management
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink/60">
            Manage the people shown on the public team page. Use the position
            “Faculty Coordinator” or “Faculty Advisor” for faculty entries.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={reload} disabled={loading} className={secondaryButton}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button type="button" onClick={openNew} className={primaryButton}>
            <Plus size={16} /> Add member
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
              {editing ? "Edit team member" : "Add team member"}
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
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              Name
              <input
                className={inputClass}
                value={draft.name}
                onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                required
                maxLength={150}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              Position
              <input
                className={inputClass}
                value={draft.position}
                onChange={(event) => setDraft((current) => ({ ...current, position: event.target.value }))}
                required
                maxLength={150}
                placeholder="Chapter Lead, Faculty Coordinator, Faculty Advisor"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              Department
              <input
                className={inputClass}
                value={draft.department}
                onChange={(event) => setDraft((current) => ({ ...current, department: event.target.value }))}
                required
                maxLength={150}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              Display order
              <input
                className={inputClass}
                type="number"
                step="1"
                value={draft.displayOrder}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, displayOrder: Number(event.target.value) }))
                }
                required
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60 sm:col-span-2">
              Bio
              <textarea
                className={`${inputClass} min-h-24 py-3`}
                value={draft.bio ?? ""}
                onChange={(event) => setDraft((current) => ({ ...current, bio: event.target.value }))}
                maxLength={10000}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              GitHub URL
              <input
                className={inputClass}
                type="url"
                value={draft.githubUrl ?? ""}
                onChange={(event) => setDraft((current) => ({ ...current, githubUrl: event.target.value }))}
                maxLength={2048}
                placeholder="https://..."
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              LinkedIn URL
              <input
                className={inputClass}
                type="url"
                value={draft.linkedinUrl ?? ""}
                onChange={(event) => setDraft((current) => ({ ...current, linkedinUrl: event.target.value }))}
                maxLength={2048}
                placeholder="https://..."
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
              Email
              <input
                className={inputClass}
                type="email"
                value={draft.email ?? ""}
                onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
                maxLength={254}
              />
            </label>
          </div>

          <div className="mt-4 border-t border-ink/8 pt-4">
            <p className="text-xs font-semibold text-ink/60">Photo</p>
            <p className="mt-1 text-xs text-ink/45">JPEG, PNG or WebP, up to 500 KB.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {imagePreview && (
                <span className="relative grid size-20 place-items-center overflow-hidden rounded-[var(--radius-card)] bg-mint/15 font-display text-sm font-bold text-ink">
                  <Image
                    src={imagePreview}
                    alt=""
                    width={80}
                    height={80}
                    unoptimized
                    className="size-full object-cover"
                  />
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
            {busy ? "Saving..." : editing ? "Save changes" : "Add member"}
          </button>
        </form>
      )}

      <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)]">
        <div className="flex items-center justify-between border-b border-ink/8 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold">Team members</h3>
            <p className="text-xs text-ink/50">
              {members.length} {members.length === 1 ? "person" : "people"}
            </p>
          </div>
          {loading && <LoaderCircle size={17} className="animate-spin text-ink/45" />}
        </div>
        {!loading && members.length === 0 && !error ? (
          <div className="px-5 py-12 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-[var(--radius-card)] bg-mint/15 text-ink">
              <Users size={20} />
            </span>
            <p className="mt-3 font-display text-xl font-bold">No team members yet</p>
            <p className="mt-1 text-sm text-ink/55">Add the first person to show them on the public team page.</p>
          </div>
        ) : (
          <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
            {members.map((member) => (
              <article key={member.id} className="rounded-[var(--radius-card)] border border-ink/10 p-4">
                <div className="flex items-start gap-3">
                  <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-card)] bg-mint/15 font-display text-sm font-bold text-ink">
                    {member.imageUrl ? (
                      <Image
                        src={member.imageUrl}
                        alt=""
                        width={48}
                        height={48}
                        unoptimized
                        className="size-full object-cover"
                      />
                    ) : (
                      initials(member.name)
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-bold">{member.name}</p>
                    <p className="text-sm text-ink/60">{member.position}</p>
                    <p className="mt-0.5 truncate text-xs text-ink/45">{member.department}</p>
                  </div>
                  <span className="font-mono text-xs text-ink/40">#{member.displayOrder}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-ink/8 pt-3">
                  <button type="button" onClick={() => openEdit(member)} disabled={removingId !== null} className={secondaryButton}>
                    <Pencil size={13} /> Edit
                  </button>
                  {member.imageUrl && (
                    <button
                      type="button"
                      onClick={() => void removeImage(member)}
                      disabled={removingId !== null}
                      className={secondaryButton}
                    >
                      Remove image
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void removeMember(member)}
                    disabled={removingId !== null}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-coral hover:bg-coral/8 disabled:opacity-50"
                  >
                    {removingId === member.id ? (
                      <LoaderCircle size={13} className="animate-spin" />
                    ) : (
                      <Trash2 size={13} />
                    )}
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
