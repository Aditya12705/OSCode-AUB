"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import type { EventCreateInput, EventInput, OsCodeEvent } from "@/lib/api/event-types";
import { createAdminEvent, replaceAdminEvent } from "@/lib/api/events";
import { EventImage, resolveEventImageUrl } from "@/features/events/event-image";

type EventFields = Omit<EventInput, "hostedBy" | "capacity" | "description" | "hostDescription"> & {
  hostedBy: string;
  capacity: string;
  description: string;
  hostDescription: string;
};
type FieldKey = keyof EventFields | "banner" | "images";

const emptyFields: EventFields = {
  title: "", description: "", venue: "", hostedBy: "", hostDescription: "", startAt: "", endAt: "", registrationDeadline: "", capacity: "", status: "UPCOMING",
};
const inputClass = "min-h-11 w-full rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15";
const maxImageBytes = 500 * 1024;

function localInput(value?: string | null) {
  return value ? value.slice(0, 16) : "";
}

function localApiValue(value: string) {
  return value.length === 16 ? `${value}:00` : value;
}

function fieldsFromEvent(event?: OsCodeEvent): EventFields {
  if (!event) return emptyFields;
  return {
    title: event.title,
    description: event.description ?? "",
    venue: event.venue,
    // Event responses now contain display profiles, while update requests still
    // require user UUIDs. The API does not return those UUIDs for prefill.
    hostedBy: "",
    hostDescription: event.hostDescription ?? "",
    startAt: localInput(event.startAt),
    endAt: localInput(event.endAt),
    registrationDeadline: localInput(event.registrationDeadline),
    capacity: event.capacity === null ? "" : String(event.capacity),
    status: event.status,
  };
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-semibold text-ink"><span>{label}</span>{children}{hint && <span className="text-xs font-normal text-ink/50">{hint}</span>}{error && <span role="alert" className="text-xs font-semibold text-coral">{error}</span>}</label>;
}

export function AdminEventForm({ event, onSaved, onCancel }: { event?: OsCodeEvent; onSaved: (saved: OsCodeEvent) => void; onCancel: () => void }) {
  const [fields, setFields] = useState<EventFields>(() => fieldsFromEvent(event));
  const [keepRegistrationOpen, setKeepRegistrationOpen] = useState(() => event?.registrationOverride === true);
  const [banner, setBanner] = useState<File | null>(null);
  const [extraImages, setExtraImages] = useState<{ file: File; url: string }[]>([]);
  const [clearHosts, setClearHosts] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const currentBanner = resolveEventImageUrl(event?.bannerUrl);
  const bannerFallback = <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_80%_20%,color-mix(in_srgb, var(--color-muted)_45%,transparent),transparent_48%),linear-gradient(125deg,var(--color-surface),var(--color-raised))] px-5 text-center text-xs font-semibold text-[var(--color-text)]">{event?.bannerUrl ? "Stored banner key needs NEXT_PUBLIC_SUPABASE_STORAGE_PUBLIC_BASE_URL to display." : "No banner on this event."}</div>;

  function setField<K extends keyof EventFields>(key: K, value: EventFields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => { const next = { ...current }; delete next[key]; return next; });
    setMessage(null);
  }

  function chooseBanner(file?: File) {
    setBanner(null);
    setErrors((current) => { const next = { ...current }; delete next.banner; return next; });
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrors((current) => ({ ...current, banner: "Choose a JPEG, PNG, or WebP image." }));
      return;
    }
    if (file.size > maxImageBytes) {
      setErrors((current) => ({ ...current, banner: "Choose an image no larger than 500 KB." }));
      return;
    }
    setBanner(file);
  }

  function chooseImages(files: FileList | null) {
    const selected = Array.from(files ?? []);
    if (selected.length === 0) return;
    const accepted: { file: File; url: string }[] = [];
    let message: string | null = null;
    for (const file of selected) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        message = "Choose JPEG, PNG, or WebP images.";
        continue;
      }
      if (file.size > maxImageBytes) {
        message = "Choose images no larger than 500 KB each.";
        continue;
      }
      accepted.push({ file, url: URL.createObjectURL(file) });
    }
    setErrors((current) => {
      const next = { ...current };
      if (message) next.images = message;
      else delete next.images;
      return next;
    });
    if (accepted.length > 0) {
      setExtraImages((current) => [...current, ...accepted]);
    }
  }

  function removeExtraImage(index: number) {
    setExtraImages((current) => {
      const target = current[index];
      if (target) URL.revokeObjectURL(target.url);
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
  }

  async function save(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      const input: EventInput = {
        title: fields.title.trim(),
        description: fields.description.trim() || null,
        venue: fields.venue.trim(),
        hostedBy: clearHosts ? [] : fields.hostedBy.split(/[\n,;]+/).map((id) => id.trim()).filter(Boolean),
        hostDescription: fields.hostDescription.trim() || null,
        startAt: localApiValue(fields.startAt),
        endAt: localApiValue(fields.endAt),
        registrationDeadline: localApiValue(fields.registrationDeadline),
        registrationOverride: keepRegistrationOpen,
        capacity: fields.capacity.trim() ? Number(fields.capacity) : null,
        status: fields.status,
      };

      if (input.endAt <= input.startAt) {
        setErrors({ endAt: "End time must be after the start time." });
        return;
      }
      if (input.capacity !== null && (!Number.isInteger(input.capacity) || input.capacity <= 0)) {
        setErrors({ capacity: "Capacity must be a positive whole number, or leave it empty for unlimited capacity." });
        return;
      }

      let saved: OsCodeEvent;
      if (event) {
        // Leave hosts untouched unless the admin entered new UUIDs or asked to
        // clear them; the event response never includes the host UUIDs.
        const update: EventInput = { ...input };
        if (update.hostedBy.length === 0 && !clearHosts) delete (update as Partial<EventInput>).hostedBy;
        saved = await replaceAdminEvent(event.eventId, update, banner ?? undefined, extraImages.map((item) => item.file));
      } else {
        if (fields.status !== "DRAFT" && fields.status !== "UPCOMING") {
          setErrors({ status: "New events can only be created as draft or upcoming." });
          return;
        }
        const createInput: EventCreateInput = { ...input, status: fields.status };
        saved = await createAdminEvent(createInput, banner ?? undefined, extraImages.map((item) => item.file));
      }
      onSaved(saved);
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors) {
        const mapped: Partial<Record<FieldKey, string>> = {};
        for (const [field, text] of Object.entries(error.fieldErrors)) {
          const key = field.split(/[.[\]]/).filter(Boolean).at(-1)?.replace(/[-_](.)/g, (_, char: string) => char.toUpperCase()) as FieldKey | undefined;
          if (key && ["title", "description", "venue", "hostedBy", "hostDescription", "startAt", "endAt", "registrationDeadline", "capacity", "status", "banner", "images"].includes(key)) mapped[key] = text;
        }
        setErrors(mapped);
        setMessage(Object.keys(mapped).length ? "Review the highlighted fields." : error.message);
      } else {
        setMessage(error instanceof Error ? error.message : "The event could not be saved.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event title" error={errors.title}><input className={inputClass} value={fields.title} onChange={(eventChange) => setField("title", eventChange.target.value)} required maxLength={180} aria-invalid={Boolean(errors.title)}/></Field>
        <Field label="Venue" error={errors.venue}><input className={inputClass} value={fields.venue} onChange={(eventChange) => setField("venue", eventChange.target.value)} required maxLength={180} aria-invalid={Boolean(errors.venue)}/></Field>
        <Field label="Starts" error={errors.startAt}><input className={inputClass} type="datetime-local" value={fields.startAt} onChange={(eventChange) => setField("startAt", eventChange.target.value)} required aria-invalid={Boolean(errors.startAt)}/></Field>
        <Field label="Ends" error={errors.endAt}><input className={inputClass} type="datetime-local" value={fields.endAt} onChange={(eventChange) => setField("endAt", eventChange.target.value)} required aria-invalid={Boolean(errors.endAt)}/></Field>
        <Field label="Registration deadline" hint="Registration stays open until this time, even after the event starts." error={errors.registrationDeadline}><input className={inputClass} type="datetime-local" value={fields.registrationDeadline} onChange={(eventChange) => setField("registrationDeadline", eventChange.target.value)} required aria-invalid={Boolean(errors.registrationDeadline)}/></Field>
        <label className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-ink/12 p-3 text-xs font-medium text-ink/70 sm:col-span-2"><input type="checkbox" checked={keepRegistrationOpen} onChange={(eventChange) => setKeepRegistrationOpen(eventChange.target.checked)} className="mt-0.5 size-4 accent-ink"/><span><span className="font-semibold text-ink">Keep registration open past the deadline</span><span className="mt-0.5 block text-ink/50">Registrations stay open until you switch this off, or until the capacity is filled.</span></span></label>
        <Field label="Capacity" hint="Leave empty for unlimited capacity." error={errors.capacity}><input className={inputClass} type="number" min="1" step="1" inputMode="numeric" value={fields.capacity} onChange={(eventChange) => setField("capacity", eventChange.target.value)} aria-invalid={Boolean(errors.capacity)}/></Field>
        <Field label="Status" hint={event?.status === "PUBLISHED" ? "Published status is kept while you edit the event details." : undefined} error={errors.status}>{event?.status === "PUBLISHED" ? <input className={inputClass} value="Published" readOnly aria-invalid={Boolean(errors.status)}/> : <select className={inputClass} value={fields.status} onChange={(eventChange) => setField("status", eventChange.target.value as EventFields["status"])}><option value="UPCOMING">Upcoming</option><option value="DRAFT">Draft</option></select>}</Field>
        <div className="grid gap-2"><Field label="Host user UUIDs" hint={event?.hostedBy.length ? "Leave empty to keep the current hosts, or enter new user UUIDs to replace them." : "Separate existing user UUIDs with a new line or comma."} error={errors.hostedBy}><textarea disabled={clearHosts} className={`${inputClass} min-h-24 py-2.5 disabled:bg-ink/5 disabled:text-ink/45`} value={fields.hostedBy} onChange={(eventChange) => setField("hostedBy", eventChange.target.value)} aria-invalid={Boolean(errors.hostedBy)}/></Field>{event?.hostedBy.length ? <label className="flex items-center gap-2 text-xs font-medium text-ink/60"><input type="checkbox" checked={clearHosts} onChange={(eventChange) => { setClearHosts(eventChange.target.checked); setErrors((current) => ({ ...current, hostedBy: undefined })); }} className="size-4 accent-ink"/> Remove all current hosts</label> : null}</div>
        <Field label="Host description" error={errors.hostDescription}><textarea className={`${inputClass} min-h-24 py-2.5`} value={fields.hostDescription} onChange={(eventChange) => setField("hostDescription", eventChange.target.value)} aria-invalid={Boolean(errors.hostDescription)}/></Field>
        <div className="sm:col-span-2"><Field label="Description" error={errors.description}><textarea className={`${inputClass} min-h-32 py-2.5`} value={fields.description} onChange={(eventChange) => setField("description", eventChange.target.value)} aria-invalid={Boolean(errors.description)}/></Field></div>
        <div className="sm:col-span-2"><Field label="Event banner (optional)" hint="JPEG, PNG or WebP, up to 500 KB." error={errors.banner}><input className={`${inputClass} py-2`} type="file" accept="image/jpeg,image/png,image/webp" onChange={(eventChange) => chooseBanner(eventChange.target.files?.[0])} aria-invalid={Boolean(errors.banner)}/></Field>{event?.bannerUrl && <div className="relative mt-3 aspect-[2.2] max-h-64 overflow-hidden rounded-[var(--radius-card)] bg-ink"><EventImage key={currentBanner ?? event.eventId} src={currentBanner} alt={`${event.title} current banner`} fallback={bannerFallback} className="object-cover"/></div>}</div>
        <div className="sm:col-span-2">
          <Field label="More event images (optional)" hint="Select one or more JPEG, PNG or WebP images, up to 500 KB each. The cover image stays first." error={errors.images}>
            <input className={`${inputClass} py-2`} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(eventChange) => { chooseImages(eventChange.target.files); eventChange.target.value = ""; }} aria-invalid={Boolean(errors.images)}/>
          </Field>
          {event?.images && event.images.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {event.images.map((value, index) => {
                const src = resolveEventImageUrl(value);
                return (
                  <div key={`${value}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-ink">
                    <EventImage key={src ?? index} src={src} alt={`${event.title} image ${index + 2}`} fallback={bannerFallback} className="object-cover"/>
                  </div>
                );
              })}
            </div>
          )}
          {extraImages.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {extraImages.map((item, index) => (
                <div key={item.url} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.url} alt={`Selected event image ${index + 1}`} className="size-full object-cover"/>
                  <button type="button" onClick={() => removeExtraImage(index)} aria-label={`Remove selected image ${index + 1}`} className="absolute top-1.5 right-1.5 rounded-full bg-[var(--color-background)] px-2 py-1 text-[0.62rem] font-semibold text-[var(--color-text)]">Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {message && <p role="alert" className="rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral">{message}</p>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-ink/10 pt-5">
        <button type="button" onClick={onCancel} disabled={saving} className="min-h-11 rounded-full border border-ink/15 px-5 text-sm font-semibold disabled:opacity-50">Cancel</button>
        <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-[var(--color-text)] transition hover:bg-violet-deep disabled:cursor-wait disabled:opacity-50">{saving && <LoaderCircle size={16} className="animate-spin"/>}{saving ? "Saving…" : event ? "Save event" : "Create event"}</button>
      </div>
    </form>
  );
}
