"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import type { EventSpeaker, EventSpeakerInput } from "@/lib/api/event-types";
import { createAdminEventSpeaker, replaceAdminEventSpeaker } from "@/lib/api/events";

const maxImageBytes = 500 * 1024;
const inputClass = "min-h-10 w-full rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15";

export function AdminSpeakerForm({ eventId, speaker, onSaved, onCancel }: { eventId: number; speaker?: EventSpeaker; onSaved: (speaker: EventSpeaker) => void; onCancel: () => void }) {
  const [name, setName] = useState(speaker?.name ?? "");
  const [designation, setDesignation] = useState(speaker?.designation ?? "");
  const [organisation, setOrganisation] = useState(speaker?.organisation ?? "");
  const [image, setImage] = useState<File | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const input: EventSpeakerInput = { name: name.trim(), designation: designation.trim() || null, organisation: organisation.trim() || null };
      const saved = speaker
        ? await replaceAdminEventSpeaker(eventId, speaker.speakerId, input, image)
        : await createAdminEventSpeaker(eventId, input, image);
      onSaved(saved);
    } catch (cause) {
      if (cause instanceof ApiError && cause.fieldErrors) {
        setError(Object.values(cause.fieldErrors).join(" ") || cause.message);
      } else {
        setError(cause instanceof Error ? cause.message : "The speaker could not be saved.");
      }
    } finally {
      setSaving(false);
    }
  }

  function selectImage(file?: File) {
    setImage(undefined);
    setError(null);
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > maxImageBytes) {
      setError("Choose an image no larger than 500 KB.");
      return;
    }
    setImage(file);
  }

  return (
    <form onSubmit={save} className="grid gap-3 rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-4 sm:grid-cols-2">
      <label className="grid gap-1 text-xs font-semibold text-ink/65 sm:col-span-2">Name<input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} required maxLength={120}/></label>
      <label className="grid gap-1 text-xs font-semibold text-ink/65">Designation (optional)<input className={inputClass} value={designation} onChange={(event) => setDesignation(event.target.value)}/></label>
      <label className="grid gap-1 text-xs font-semibold text-ink/65">Organisation (optional)<input className={inputClass} value={organisation} onChange={(event) => setOrganisation(event.target.value)}/></label>
      <label className="grid gap-1 text-xs font-semibold text-ink/65 sm:col-span-2">Speaker image (optional, max 500 KB)<input className={`${inputClass} py-2`} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => selectImage(event.target.files?.[0])}/></label>
      {error && <p role="alert" className="text-xs font-semibold text-coral sm:col-span-2">{error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={onCancel} disabled={saving} className="rounded-full border border-ink/15 px-4 py-2 text-xs font-semibold">Cancel</button><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-bold text-[var(--color-text)] disabled:opacity-50">{saving && <LoaderCircle size={13} className="animate-spin"/>}{saving ? "Saving…" : speaker ? "Save speaker" : "Add speaker"}</button></div>
    </form>
  );
}
