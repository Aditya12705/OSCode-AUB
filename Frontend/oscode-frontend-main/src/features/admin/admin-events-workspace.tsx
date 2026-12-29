"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Check, Clock3, LoaderCircle, MapPin, Plus, RotateCcw, Trash2, Users, X } from "lucide-react";
import type { EventStatus, EventSpeaker, OsCodeEvent } from "@/lib/api/event-types";
import { cancelAdminEvent, completeAdminEvent, deleteAdminEvent, getAdminEvent, getAdminEventSpeaker, getAdminEventSpeakers, getAdminEvents, publishAdminEvent, unpublishAdminEvent, deleteAdminEventSpeaker, type AdminEventListQuery } from "@/lib/api/events";
import { AdminEventForm } from "./admin-event-form";
import { AdminSpeakerForm } from "./admin-speaker-form";
import { EventImage, resolveEventImageUrl } from "@/features/events/event-image";
import { registeredCountLabel } from "@/features/events/event-presentation";

type WorkspaceView = "list" | "create" | "edit" | "detail";
const statuses: EventStatus[] = ["DRAFT", "UPCOMING", "PUBLISHED", "CANCELLED", "COMPLETED"];
const sortFields: NonNullable<AdminEventListQuery["sortBy"]>[] = ["startAt", "eventId", "title", "endAt", "createdAt", "updatedAt", "status"];
const statusClasses: Record<EventStatus, string> = {
  DRAFT: "bg-ink/7 text-ink/65",
  UPCOMING: "bg-violet/10 text-violet-deep",
  PUBLISHED: "bg-mint/15 text-ink",
  CANCELLED: "bg-coral/10 text-coral",
  COMPLETED: "bg-ink/8 text-ink/60",
};

function displayDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function StatusPill({ status }: { status: EventStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.1em] ${statusClasses[status]}`}>{status.toLowerCase()}</span>;
}

function EventThumbnail({ event }: { event: OsCodeEvent }) {
  const image = [...(event.images ?? []), event.bannerUrl]
    .map((value) => resolveEventImageUrl(value))
    .find((value): value is string => Boolean(value));
  const fallback = <span aria-hidden className="grid size-full place-items-center bg-[radial-gradient(ellipse_at_80%_20%,color-mix(in_srgb, var(--color-muted)_55%,transparent),transparent_52%),linear-gradient(125deg,var(--color-raised),var(--color-surface))] text-[var(--color-text)]"><CalendarDays size={18}/></span>;
  return <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-card)] bg-ink"><EventImage key={image ?? event.eventId} src={image ?? null} alt={`${event.title} banner`} fallback={fallback} className="object-cover"/></span>;
}

function SpeakerList({ event, onChanged }: { event: OsCodeEvent; onChanged: () => void }) {
  const [speakers, setSpeakers] = useState(event.speakers);
  const [loading, setLoading] = useState(true);
  const [loadRevision, setLoadRevision] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingSpeaker, setEditingSpeaker] = useState<EventSpeaker | undefined>();
  const [loadingSpeakerId, setLoadingSpeakerId] = useState<number | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getAdminEventSpeakers(event.eventId).then((result) => {
      if (active) setSpeakers(result);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Speakers could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [event.eventId, loadRevision]);

  async function removeSpeaker(speaker: EventSpeaker) {
    if (!window.confirm(`Remove ${speaker.name} from this event?`)) return;
    setRemovingId(speaker.speakerId);
    setError(null);
    try {
      await deleteAdminEventSpeaker(event.eventId, speaker.speakerId);
      setSpeakers((current) => current.filter((item) => item.speakerId !== speaker.speakerId));
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The speaker could not be removed.");
    } finally {
      setRemovingId(null);
    }
  }

  async function editSpeaker(speakerId: number) {
    setLoadingSpeakerId(speakerId);
    setError(null);
    try {
      setEditingSpeaker(await getAdminEventSpeaker(event.eventId, speakerId));
      setShowForm(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Speaker details could not be loaded.");
    } finally {
      setLoadingSpeakerId(null);
    }
  }

  function closeForm() {
    setShowForm(false);
    setEditingSpeaker(undefined);
  }

  return (
    <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.15em] text-violet-deep">Event people</p><h3 className="mt-1 font-display text-xl font-bold">Speakers</h3><p className="mt-1 text-xs text-ink/50">Add, retrieve, update, or remove speakers for this event.</p></div><div className="flex gap-2"><button type="button" onClick={() => { setLoading(true); setError(null); setLoadRevision((current) => current + 1); }} disabled={loading} className="grid size-10 place-items-center rounded-full border border-ink/12 disabled:opacity-50" aria-label="Reload event speakers">{loading ? <LoaderCircle size={15} className="animate-spin"/> : <RotateCcw size={15}/>}</button><button type="button" onClick={() => { setEditingSpeaker(undefined); setShowForm(true); }} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-xs font-bold text-[var(--color-text)]"><Plus size={15}/> Add speaker</button></div></div>
      {error && <p role="alert" className="mb-4 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral">{error}</p>}
      {(showForm || editingSpeaker) && <div className="mb-4"><AdminSpeakerForm eventId={event.eventId} speaker={editingSpeaker} onCancel={closeForm} onSaved={(saved) => { setSpeakers((current) => editingSpeaker ? current.map((item) => item.speakerId === saved.speakerId ? saved : item) : [...current, saved]); closeForm(); onChanged(); }}/></div>}
      {loading && speakers.length === 0 ? <p role="status" className="rounded-[var(--radius-card)] bg-[var(--color-raised)] px-4 py-5 text-sm text-ink/55">Loading speakers…</p> : speakers.length === 0 && !showForm && !editingSpeaker ? <p className="rounded-[var(--radius-card)] bg-[var(--color-raised)] px-4 py-5 text-sm text-ink/55">No speakers have been added to this event.</p> : <div className="space-y-2">{speakers.map((speaker) => { const image = resolveEventImageUrl(speaker.imageUrl); const fallback = <span aria-hidden className="grid size-full place-items-center bg-violet/10 font-display font-bold text-violet-deep">{speaker.name.trim().charAt(0).toUpperCase()}</span>; return <div key={speaker.speakerId} className="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] bg-[var(--color-raised)] p-3"><span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-violet/10"><EventImage key={image ?? speaker.speakerId} src={image} alt={`${speaker.name} portrait`} fallback={fallback} className="object-cover"/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{speaker.name}</p><p className="truncate text-xs text-ink/55">{[speaker.designation, speaker.organisation].filter(Boolean).join(" · ") || "Speaker"}</p></div><button type="button" disabled={loadingSpeakerId === speaker.speakerId} onClick={() => void editSpeaker(speaker.speakerId)} className="rounded-full border border-ink/12 px-3 py-1.5 text-xs font-semibold hover:bg-[var(--color-text)] disabled:opacity-50">{loadingSpeakerId === speaker.speakerId ? "Loading…" : "View / edit"}</button><button type="button" disabled={removingId === speaker.speakerId} onClick={() => void removeSpeaker(speaker)} aria-label={`Remove ${speaker.name}`} className="grid size-8 place-items-center rounded-full text-coral hover:bg-coral/10 disabled:opacity-50">{removingId === speaker.speakerId ? <LoaderCircle size={15} className="animate-spin"/> : <Trash2 size={15}/>}</button></div>; })}</div>}
    </section>
  );
}

export function AdminEventsWorkspace() {
  const [view, setView] = useState<WorkspaceView>("list");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState<NonNullable<AdminEventListQuery["sortBy"]>>("startAt");
  const [sortOrder, setSortOrder] = useState<NonNullable<AdminEventListQuery["sortOrder"]>>("ASC");
  const [status, setStatus] = useState<EventStatus | "">("");
  const [events, setEvents] = useState<OsCodeEvent[]>([]);
  const [pageInfo, setPageInfo] = useState<{ totalElements: number; totalPages: number; first: boolean; last: boolean } | null>(null);
  const [selected, setSelected] = useState<OsCodeEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [openingEventId, setOpeningEventId] = useState<number | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const query: AdminEventListQuery = { page, size: pageSize, sortBy, sortOrder, status: status || undefined };
    void getAdminEvents(query).then((result) => {
      if (!active) return;
      setEvents(result.content);
      setPageInfo({ totalElements: result.totalElements, totalPages: result.totalPages, first: result.first, last: result.last });
      setError(null);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Events could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [page, pageSize, sortBy, sortOrder, status, reloadCount]);

  async function openEvent(eventId: number) {
    setDetailLoading(true);
    setOpeningEventId(eventId);
    setError(null);
    setMessage(null);
    try {
      setSelected(await getAdminEvent(eventId));
      setView("detail");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Event details could not be loaded.");
    } finally {
      setDetailLoading(false);
      setOpeningEventId(null);
    }
  }

  async function refreshSelected() {
    if (!selected) return;
    setDetailLoading(true);
    try {
      setSelected(await getAdminEvent(selected.eventId));
      setReloadCount((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The updated event could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function deleteFromList(event: OsCodeEvent) {
    if (!window.confirm(`Delete “${event.title}”? This cannot be undone.`)) return;
    setBusyAction(`delete-${event.eventId}`);
    setError(null);
    setMessage(null);
    try {
      await deleteAdminEvent(event.eventId);
      setMessage(`“${event.title}” was deleted.`);
      setLoading(true);
      if (events.length === 1) setPage((current) => Math.max(0, current - 1));
      setReloadCount((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The event could not be deleted.");
    } finally {
      setBusyAction(null);
    }
  }

  async function runAction(action: "publish" | "unpublish" | "complete" | "cancel" | "delete") {
    if (!selected) return;
    if (action === "cancel" && !window.confirm(`Cancel “${selected.title}”?`)) return;
    if (action === "delete" && !window.confirm(`Delete “${selected.title}”? This cannot be undone.`)) return;
    setBusyAction(action);
    setError(null);
    setMessage(null);
    try {
      if (action === "publish") setSelected(await publishAdminEvent(selected.eventId));
      if (action === "unpublish") setSelected(await unpublishAdminEvent(selected.eventId));
      if (action === "complete") setSelected(await completeAdminEvent(selected.eventId));
      if (action === "cancel") setSelected(await cancelAdminEvent(selected.eventId));
      if (action === "delete") {
        await deleteAdminEvent(selected.eventId);
        setSelected(null);
        setView("list");
        setMessage("Event deleted.");
      } else {
        setMessage(
          `Event ${
            action === "complete"
              ? "completed"
              : action === "publish"
                ? "published"
                : action === "unpublish"
                  ? "unpublished"
                  : action === "cancel"
                    ? "cancelled"
                    : "updated"
          }.`,
        );
      }
      setReloadCount((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `The event could not be ${action === "delete" ? "deleted" : `${action}ed`}.`);
    } finally {
      setBusyAction(null);
    }
  }

  function applyStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setPage(0);
    setReloadCount((current) => current + 1);
  }

  if (view === "create" || view === "edit") {
    const editing = view === "edit" ? selected ?? undefined : undefined;
    return <section className="max-w-5xl rounded-[1.75rem] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-8"><button type="button" onClick={() => setView(editing ? "detail" : "list")} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-ink"><ArrowLeft size={16}/> Back to events</button><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">Event workspace</p><h2 className="mb-2 mt-1 font-display text-2xl font-bold">{editing ? "Edit event" : "Create event"}</h2><p className="mb-6 max-w-2xl text-sm leading-relaxed text-ink/60">{editing ? "Update the event details. Its lifecycle status is managed with the event actions." : "Create a draft or upcoming event. Publish it after the details are ready."}</p><AdminEventForm key={editing?.eventId ?? "new-event"} event={editing} onCancel={() => setView(editing ? "detail" : "list")} onSaved={(saved) => { setSelected(saved); setView("detail"); setMessage(editing ? "Event changes saved." : "Event created."); setReloadCount((current) => current + 1); }}/></section>;
  }

  if (view === "detail" && selected) {
    const editable = selected.status !== "CANCELLED" && selected.status !== "COMPLETED";
    return <div className="max-w-5xl space-y-5"><section className="rounded-[1.75rem] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-8"><div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><button type="button" onClick={() => { setView("list"); setMessage(null); }} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-ink"><ArrowLeft size={16}/> Back to events</button><div className="flex flex-wrap items-center gap-2"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">Event {selected.eventId}</p><StatusPill status={selected.status}/></div><h2 className="mt-2 font-display text-3xl font-bold tracking-tight">{selected.title}</h2><p className="mt-2 text-sm text-ink/55">{selected.venue}</p></div><div className="flex flex-wrap gap-2">{editable && <button type="button" onClick={() => setView("edit")} className="min-h-10 rounded-full border border-ink/15 px-4 text-xs font-semibold">Edit details</button>}{(selected.status === "DRAFT" || selected.status === "UPCOMING") && <button type="button" disabled={Boolean(busyAction)} onClick={() => void runAction("publish")} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-xs font-bold text-[var(--color-text)] disabled:opacity-50">{busyAction === "publish" ? <LoaderCircle size={14} className="animate-spin"/> : <ArrowUpRight size={14}/>} Publish</button>}{selected.status === "PUBLISHED" && <><button type="button" disabled={Boolean(busyAction)} onClick={() => void runAction("unpublish")} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/15 px-4 text-xs font-semibold disabled:opacity-50">Unpublish</button><button type="button" disabled={Boolean(busyAction)} onClick={() => void runAction("complete")} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/15 px-4 text-xs font-semibold disabled:opacity-50"><Check size={14}/> Complete</button><button type="button" disabled={Boolean(busyAction)} onClick={() => void runAction("cancel")} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-coral/25 px-4 text-xs font-semibold text-coral disabled:opacity-50"><X size={14}/> Cancel event</button></>}<button type="button" disabled={Boolean(busyAction)} onClick={() => void runAction("delete")} aria-label="Delete event" className="grid size-10 place-items-center rounded-full text-coral hover:bg-coral/8 disabled:opacity-50"><Trash2 size={16}/></button></div></div>
        {message && <p role="status" className="mb-5 rounded-[var(--radius-card)] border border-mint/35 bg-mint/10 p-3 text-sm">{message}</p>}{error && <p role="alert" className="mb-5 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral">{error}</p>}
        <div className="grid gap-3 sm:grid-cols-2"><div className="flex items-start gap-3 rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><CalendarDays size={17} className="mt-0.5 text-violet-deep"/><div><p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Schedule</p><p className="mt-1 text-sm font-semibold">{displayDate(selected.startAt)}</p><p className="text-xs text-ink/55">Until {displayDate(selected.endAt)}</p></div></div><div className="flex items-start gap-3 rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><Clock3 size={17} className="mt-0.5 text-violet-deep"/><div><p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Registration deadline</p><p className="mt-1 text-sm font-semibold">{displayDate(selected.registrationDeadline)}</p>{selected.registrationOverride && <p className="text-xs font-semibold text-violet-deep">Stays open past the deadline</p>}<p className="text-xs text-ink/55">{registeredCountLabel(selected.total_registered)} · {selected.capacity === null ? "Unlimited capacity" : `Capacity: ${selected.capacity}`}</p></div></div><div className="rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Description</p><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{selected.description || "No description provided."}</p></div><div className="rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Host details</p><p className="mt-1 text-sm leading-relaxed">{selected.hostDescription || "No host description provided."}</p>{selected.hostedBy.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{selected.hostedBy.map((host, index) => { const image = resolveEventImageUrl(host.img_url); const fallback = <span aria-hidden className="grid size-full place-items-center bg-violet/10 font-display text-xs font-bold text-violet-deep">{host.host_name.trim().charAt(0).toUpperCase()}</span>; return <li key={`${host.host_name}-${index}`} className="flex items-center gap-2 rounded-full bg-[var(--color-raised)] px-2 py-1.5 text-xs font-semibold"><span className="relative grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-violet/10"><EventImage key={image ?? host.host_name} src={image} alt={`${host.host_name} profile`} fallback={fallback} className="object-cover"/></span>{host.host_name}</li>; })}</ul>}</div><div className="rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Record metadata</p><p className="mt-2 break-all text-xs text-ink/60">Created by · {selected.createdBy}</p><p className="mt-2 text-xs text-ink/60">Created · {displayDate(selected.createdAt)}</p><p className="mt-1 text-xs text-ink/60">Updated · {displayDate(selected.updatedAt)}</p></div></div>
        </section><SpeakerList event={selected} onChanged={() => void refreshSelected()}/>
      </div>;
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">Event workspace</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight">Event management</h2><p className="mt-2 max-w-2xl text-sm text-ink/60">Create events, manage speakers and move events through their documented lifecycle.</p></div><button type="button" onClick={() => { setError(null); setMessage(null); setView("create"); }} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-[var(--color-text)] transition hover:bg-violet-deep"><Plus size={17}/> Create event</button></section>
      {message && <p role="status" className="rounded-[var(--radius-card)] border border-mint/35 bg-mint/10 p-3 text-sm">{message}</p>}{error && view === "list" && <div className="rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral"><p role="alert">{error}</p><button type="button" onClick={() => { setLoading(true); setError(null); setReloadCount((current) => current + 1); }} className="mt-2 inline-flex items-center gap-2 text-xs font-bold underline"><RotateCcw size={13}/> Retry</button></div>}
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-4 sm:p-5"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/45">Event directory</p><p className="mt-1 text-sm text-ink/55">{pageInfo ? `${pageInfo.totalElements} events` : "Loading events"}</p></div><form onSubmit={applyStatus} className="flex flex-wrap items-end gap-2"><label className="grid gap-1.5 text-xs font-semibold text-ink/60">Status<select value={status} onChange={(event) => { setStatus(event.target.value as EventStatus | ""); setPage(0); setLoading(true); }} className="min-h-10 min-w-36 rounded-[var(--radius-card)] border border-ink/12 bg-[var(--color-raised)] px-3 text-sm text-ink"><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-ink/60">Sort by<select value={sortBy} onChange={(event) => { setSortBy(event.target.value as NonNullable<AdminEventListQuery["sortBy"]>); setPage(0); setLoading(true); }} className="min-h-10 min-w-32 rounded-[var(--radius-card)] border border-ink/12 bg-[var(--color-raised)] px-3 text-sm text-ink">{sortFields.map((item) => <option key={item} value={item}>{item === "eventId" ? "Event ID" : item.replace(/([A-Z])/g, " $1").replace(/^./, (first) => first.toUpperCase())}</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold text-ink/60">Order<select value={sortOrder} onChange={(event) => { setSortOrder(event.target.value as NonNullable<AdminEventListQuery["sortOrder"]>); setPage(0); setLoading(true); }} className="min-h-10 min-w-28 rounded-[var(--radius-card)] border border-ink/12 bg-[var(--color-raised)] px-3 text-sm text-ink"><option value="ASC">Ascending</option><option value="DESC">Descending</option></select></label><label className="grid gap-1.5 text-xs font-semibold text-ink/60">Per page<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); setLoading(true); }} className="min-h-10 min-w-24 rounded-[var(--radius-card)] border border-ink/12 bg-[var(--color-raised)] px-3 text-sm text-ink"><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option><option value={100}>100</option></select></label><button type="submit" className="grid size-10 place-items-center rounded-[var(--radius-card)] border border-ink/12" aria-label="Refresh event list">{loading ? <LoaderCircle size={15} className="animate-spin"/> : <RotateCcw size={15}/>}</button></form></section>
      <section className="overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)]"><div className="flex items-center justify-between border-b border-ink/8 px-5 py-4"><h3 className="font-display text-lg font-bold">Events</h3>{loading && <LoaderCircle size={17} className="animate-spin text-ink/45"/>}</div>{events.length === 0 && !loading && !error ? <div className="px-5 py-14 text-center"><p className="font-display text-xl font-bold">No events found</p><p className="mt-2 text-sm text-ink/55">Create an event or choose another status filter.</p></div> : <div className="divide-y divide-ink/8">{events.map((event) => <article key={event.eventId} className="flex flex-wrap items-center gap-4 px-5 py-4"><EventThumbnail event={event}/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h4 className="truncate font-display text-base font-bold">{event.title}</h4><StatusPill status={event.status}/></div><p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/55"><span className="inline-flex items-center gap-1"><Clock3 size={12}/>{displayDate(event.startAt)}</span><span className="inline-flex items-center gap-1"><MapPin size={12}/>{event.venue}</span><span className="inline-flex items-center gap-1"><Users size={12}/>{registeredCountLabel(event.total_registered)}</span><span>{event.speakers.length} speakers</span></p></div><div className="flex items-center gap-2"><button type="button" disabled={detailLoading || busyAction !== null} onClick={() => void openEvent(event.eventId)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/12 px-3 text-xs font-semibold hover:bg-ink/5 disabled:opacity-50">{openingEventId === event.eventId ? <LoaderCircle size={13} className="animate-spin"/> : null}Manage <ArrowUpRight size={13}/></button><button type="button" disabled={busyAction !== null} onClick={() => void deleteFromList(event)} aria-label={`Delete ${event.title}`} title="Delete event" className="grid size-9 place-items-center rounded-full text-coral hover:bg-coral/8 disabled:opacity-50">{busyAction === `delete-${event.eventId}` ? <LoaderCircle size={15} className="animate-spin"/> : <Trash2 size={15}/>}</button></div></article>)}</div>}{pageInfo && pageInfo.totalPages > 1 && <div className="flex items-center justify-between border-t border-ink/8 px-5 py-4"><p className="text-xs text-ink/55">Page {page + 1} of {pageInfo.totalPages}</p><div className="flex gap-2"><button type="button" disabled={pageInfo.first || loading} onClick={() => { setLoading(true); setPage((current) => Math.max(0, current - 1)); }} className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40" aria-label="Previous page"><ArrowLeft size={15}/></button><button type="button" disabled={pageInfo.last || loading} onClick={() => { setLoading(true); setPage((current) => current + 1); }} className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40" aria-label="Next page"><ArrowRight size={15}/></button></div></div>}</section>
      <Link href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-violet-deep">View public events <ArrowUpRight size={15}/></Link>
    </div>
  );
}
