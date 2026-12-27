"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, Clock3, LoaderCircle, Mail, MapPin, RotateCcw, Trash2, UserRound } from "lucide-react";
import type { OsCodeEvent } from "@/lib/api/event-types";
import { getAllAdminEvents } from "@/lib/api/events";
import type { AdminEventRegistration, RegistrationListQuery, RegistrationPage } from "@/lib/api/registrations";
import { deleteAdminRegistration, getAdminEventRegistrations, getAdminRegistration, getAdminRegistrations } from "@/lib/api/registrations";

type ViewMode = "all" | "event";
type SortField = NonNullable<RegistrationListQuery["sortBy"]>;
const sortFields: SortField[] = ["registeredAt", "registrationId", "status"];
const inputClass = "min-h-10 rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3 text-sm text-ink outline-none focus:border-violet focus:ring-2 focus:ring-violet/15";

function displayDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function StatusBadge() {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/15 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.1em] text-ink"><CheckCircle2 size={12}/> Confirmed</span>;
}

export function AdminRegistrationsWorkspace({ initialEventId }: { initialEventId?: number }) {
  const [mode, setMode] = useState<ViewMode>(initialEventId ? "event" : "all");
  const [eventIdValue, setEventIdValue] = useState(initialEventId ? String(initialEventId) : "");
  const [availableEvents, setAvailableEvents] = useState<OsCodeEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [eventsReload, setEventsReload] = useState(0);
  const [activeEventId, setActiveEventId] = useState<number | undefined>(initialEventId);
  const [activeEventFilter, setActiveEventFilter] = useState<number | undefined>();
  const [statusFilter, setStatusFilter] = useState<"" | "CONFIRMED">("");
  const [activeStatus, setActiveStatus] = useState<"" | "CONFIRMED">("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [sortBy, setSortBy] = useState<SortField>("registeredAt");
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC");
  const [rows, setRows] = useState<AdminEventRegistration[]>([]);
  const [searchText, setSearchText] = useState("");
  const [pageInfo, setPageInfo] = useState<RegistrationPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshCount, setRefreshCount] = useState(0);
  const [selected, setSelected] = useState<AdminEventRegistration | null>(null);
  const [detailLoadingId, setDetailLoadingId] = useState<number | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadAvailableEvents() {
      try {
        const events = await getAllAdminEvents();
        if (active) {
          setAvailableEvents(events);
          setEventsError(null);
        }
      } catch (cause) {
        if (active) setEventsError(cause instanceof Error ? cause.message : "Events could not be loaded.");
      } finally {
        if (active) setEventsLoading(false);
      }
    }
    void loadAvailableEvents();
    return () => { active = false; };
  }, [eventsReload]);

  useEffect(() => {
    let active = true;
    const query = { page, size, sortBy, sortOrder } as const;
    const request = mode === "event"
      ? activeEventId === undefined ? null : getAdminEventRegistrations(activeEventId, query)
      : getAdminRegistrations({ ...query, eventId: activeEventFilter, status: activeStatus || undefined });

    if (!request) return () => { active = false; };

    void request.then((result) => {
      if (!active) return;
      setRows(result.content);
      setPageInfo(result);
      setError(null);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Registrations could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [activeEventFilter, activeEventId, activeStatus, mode, page, refreshCount, size, sortBy, sortOrder]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const rawEventId = eventIdValue.trim();
    const parsedEventId = rawEventId ? Number(rawEventId) : undefined;
    if (rawEventId && (!Number.isSafeInteger(parsedEventId) || Number(parsedEventId) < 1)) {
      setError("Enter a valid positive event ID.");
      return;
    }
    if (mode === "event" && parsedEventId === undefined) {
      setError("Enter an event ID to view its registrations.");
      return;
    }
    setError(null);
    setMessage(null);
    setSelected(null);
    setPage(0);
    setLoading(true);
    if (mode === "event") setActiveEventId(parsedEventId);
    else {
      setActiveEventFilter(parsedEventId);
      setActiveStatus(statusFilter);
    }
    setRefreshCount((value) => value + 1);
  }

  async function openRegistration(registrationId: number) {
    setDetailLoadingId(registrationId);
    setError(null);
    setMessage(null);
    try {
      setSelected(await getAdminRegistration(registrationId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Registration details could not be loaded.");
    } finally {
      setDetailLoadingId(null);
    }
  }

  async function removeRegistration(registration: AdminEventRegistration) {
    if (!window.confirm(`Delete registration ${registration.registrationId} for ${registration.userEmail}?`)) return;
    setBusyDeleteId(registration.registrationId);
    setError(null);
    setMessage(null);
    try {
      await deleteAdminRegistration(registration.registrationId);
      setMessage(`Registration ${registration.registrationId} was deleted.`);
      if (selected?.registrationId === registration.registrationId) setSelected(null);
      setLoading(true);
      if (rows.length === 1 && page > 0) setPage((current) => current - 1);
      setRefreshCount((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The registration could not be deleted.");
    } finally {
      setBusyDeleteId(null);
    }
  }

  const scopeLabel = mode === "event" ? `Event ${activeEventId ?? "—"}` : activeEventFilter ? `Event ${activeEventFilter}` : "All events";
  const query = searchText.trim().toLowerCase();
  const visibleRows = query
    ? rows.filter((registration) =>
        [
          registration.eventTitle,
          registration.userEmail,
          registration.userId,
          String(registration.registrationId),
          String(registration.eventId),
        ].some((value) => value.toLowerCase().includes(query)),
      )
    : rows;

  function exportCsv() {
    const header = [
      "Registration ID",
      "Event ID",
      "Event",
      "Attendee",
      "User ID",
      "Registered at",
      "Status",
    ];
    const records = visibleRows.map((registration) => [
      registration.registrationId,
      registration.eventId,
      registration.eventTitle,
      registration.userEmail,
      registration.userId,
      registration.registeredAt,
      registration.status,
    ]);
    const csv = [header, ...records]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "oscode-registrations.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (selected) {
    return (
      <section className="max-w-4xl rounded-[1.75rem] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-8">
        <button type="button" onClick={() => setSelected(null)} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-ink"><ArrowLeft size={16}/> Back to registrations</button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">Registration {selected.registrationId}</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight">{selected.eventTitle}</h2><p className="mt-2 text-sm text-ink/55">Event {selected.eventId} · {selected.eventVenue}</p></div>
          <button type="button" disabled={busyDeleteId === selected.registrationId} onClick={() => void removeRegistration(selected)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-coral/25 px-4 text-sm font-semibold text-coral hover:bg-coral/8 disabled:opacity-50">{busyDeleteId === selected.registrationId ? <LoaderCircle size={14} className="animate-spin"/> : <Trash2 size={14}/>} Delete registration</button>
        </div>
        {error && <p role="alert" className="mt-5 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral">{error}</p>}
        {message && <p role="status" className="mt-5 rounded-[var(--radius-card)] border border-mint/35 bg-mint/10 p-3 text-sm">{message}</p>}
        <dl className="mt-7 grid gap-3 sm:grid-cols-2">
          <div className="rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">Attendee</dt><dd className="mt-2 flex items-center gap-2 break-all text-sm font-semibold"><Mail size={15}/>{selected.userEmail}</dd></div>
          <div className="rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">User ID</dt><dd className="mt-2 break-all text-sm font-semibold">{selected.userId}</dd></div>
          <div className="rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">Event starts</dt><dd className="mt-2 flex items-center gap-2 text-sm font-semibold"><CalendarDays size={15}/>{displayDate(selected.eventStartAt)}</dd></div>
          <div className="rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">Registered at</dt><dd className="mt-2 flex items-center gap-2 text-sm font-semibold"><Clock3 size={15}/>{displayDate(selected.registeredAt)}</dd></div>
          <div className="rounded-[var(--radius-card)] bg-[var(--color-raised)] p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">Status</dt><dd className="mt-2"><StatusBadge/></dd></div>
        </dl>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">Admin workspace</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight">Event registrations</h2><p className="mt-2 max-w-2xl text-sm text-ink/60">Review confirmed attendee registrations across OSCode events or open one event’s roster.</p></div><div className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] px-4 py-3"><p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Current view</p><p className="mt-1 font-display text-lg font-bold">{pageInfo ? `${pageInfo.totalElements} registrations` : scopeLabel}</p></div></section>

      {message && <p role="status" className="rounded-[var(--radius-card)] border border-mint/35 bg-mint/10 p-3 text-sm">{message}</p>}
      {error && <div className="rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral"><p role="alert">{error}</p><button type="button" onClick={() => { setLoading(true); setError(null); setRefreshCount((value) => value + 1); }} className="mt-2 inline-flex items-center gap-2 text-xs font-bold underline"><RotateCcw size={13}/> Retry</button></div>}

      <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-4 sm:p-5">
        <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">Registration view<select value={mode} onChange={(event) => { const nextMode = event.target.value as ViewMode; setMode(nextMode); setSelected(null); setPage(0); setLoading(nextMode === "all" || activeEventId !== undefined); }} className={`${inputClass} min-w-48`}><option value="all">Across all events</option><option value="event">One event roster</option></select></label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">Event {mode === "all" ? "(optional for all events)" : "(required)"}<select className={`${inputClass} min-w-64`} value={eventIdValue} onChange={(event) => { const value = event.target.value; const eventId = value ? Number(value) : undefined; setEventIdValue(value); setSelected(null); setError(null); setMessage(null); setPage(0); setLoading(Boolean(value) || mode === "all"); if (mode === "event") setActiveEventId(eventId); else { setActiveEventFilter(eventId); setActiveStatus(statusFilter); } setRefreshCount((current) => current + 1); }} required={mode === "event"} disabled={eventsLoading || Boolean(eventsError)}><option value="">{eventsLoading ? "Loading events..." : mode === "all" ? "All events" : "Select an event"}</option>{availableEvents.map((availableEvent) => <option key={availableEvent.eventId} value={availableEvent.eventId}>{availableEvent.title} - ID {availableEvent.eventId} - {availableEvent.status}</option>)}</select></label>
          {eventsError && <div className="flex min-h-10 items-center gap-2 text-xs text-coral"><span role="alert">{eventsError}</span><button type="button" onClick={() => { setEventsLoading(true); setEventsError(null); setEventsReload((value) => value + 1); }} className="font-bold underline">Reload events</button></div>}
          {mode === "all" && <label className="grid gap-1.5 text-xs font-semibold text-ink/60">Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "" | "CONFIRMED")} className={`${inputClass} min-w-36`}><option value="">All statuses</option><option value="CONFIRMED">Confirmed</option></select></label>}
          <button type="submit" disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-xs font-bold text-[var(--color-text)] disabled:opacity-50">{loading ? <LoaderCircle size={14} className="animate-spin"/> : null}Apply filters</button>
          <button type="button" disabled={loading || (mode === "event" && activeEventId === undefined)} onClick={() => { setLoading(true); setRefreshCount((value) => value + 1); }} aria-label="Reload registrations" className="grid size-10 place-items-center rounded-full border border-ink/12 disabled:opacity-50"><RotateCcw size={15}/></button>
        </form>
        <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-ink/8 pt-4">
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">Sort by<select value={sortBy} onChange={(event) => { setSortBy(event.target.value as SortField); setPage(0); setLoading(true); }} className={`${inputClass} min-w-40`}>{sortFields.map((field) => <option key={field} value={field}>{field === "registrationId" ? "Registration ID" : field === "registeredAt" ? "Registration date" : "Status"}</option>)}</select></label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">Order<select value={sortOrder} onChange={(event) => { setSortOrder(event.target.value as "ASC" | "DESC"); setPage(0); setLoading(true); }} className={`${inputClass} min-w-32`}><option value="DESC">Newest first</option><option value="ASC">Oldest first</option></select></label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">Per page<select value={size} onChange={(event) => { setSize(Number(event.target.value)); setPage(0); setLoading(true); }} className={`${inputClass} min-w-24`}><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option><option value={100}>100</option></select></label>
        </div>
      </section>

      <section className="overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 px-5 py-4">
          <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/45">{mode === "event" ? "Event roster" : "Registration directory"}</p><h3 className="mt-1 font-display text-lg font-bold">{scopeLabel}</h3></div>
          <div className="flex flex-wrap items-center gap-2">
            <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search event, attendee, ID…" className={`${inputClass} min-w-56`} />
            <button type="button" onClick={exportCsv} disabled={visibleRows.length === 0} className="inline-flex min-h-10 items-center rounded-full border border-ink/12 px-4 text-xs font-bold disabled:opacity-40">Export CSV</button>
            {loading && <span role="status" className="inline-flex items-center gap-2 text-xs text-ink/50"><LoaderCircle size={15} className="animate-spin"/> Loading</span>}
          </div>
        </div>
        {mode === "event" && activeEventId === undefined ? <div className="px-5 py-12 text-center"><p className="font-display text-xl font-bold">Choose an event</p><p className="mt-2 text-sm text-ink/55">Select an event above to load its registration roster.</p></div> : visibleRows.length === 0 && !loading && !error ? <div className="px-5 py-12 text-center"><span className="mx-auto grid size-11 place-items-center rounded-[var(--radius-card)] bg-mint/15 text-ink"><UserRound size={20}/></span><p className="mt-4 font-display text-xl font-bold">No registrations found</p><p className="mt-2 text-sm text-ink/55">Try another event or filter.</p></div> : <div className="divide-y divide-ink/8">{visibleRows.map((registration) => <article key={registration.registrationId} className="grid gap-3 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(12rem,.8fr)_minmax(12rem,.8fr)_auto] lg:items-center">
          <div className="min-w-0"><p className="truncate font-display text-base font-bold">{registration.eventTitle}</p><p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/55"><span>Event {registration.eventId}</span><span className="inline-flex items-center gap-1"><MapPin size={12}/>{registration.eventVenue}</span></p></div>
          <div className="min-w-0"><p className="truncate text-sm font-semibold">{registration.userEmail}</p><p className="mt-1 truncate text-xs text-ink/50">{registration.userId}</p></div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><span className="inline-flex items-center gap-1.5 text-xs text-ink/60"><Clock3 size={13}/>{displayDate(registration.registeredAt)}</span><StatusBadge/></div>
          <div className="flex gap-2 lg:justify-end"><button type="button" disabled={detailLoadingId === registration.registrationId || busyDeleteId !== null} onClick={() => void openRegistration(registration.registrationId)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/12 px-3 text-xs font-semibold hover:bg-ink/5 disabled:opacity-50">{detailLoadingId === registration.registrationId ? <LoaderCircle size={13} className="animate-spin"/> : null}Details <ArrowUpRight size={13}/></button><button type="button" disabled={busyDeleteId !== null} onClick={() => void removeRegistration(registration)} aria-label={`Delete registration ${registration.registrationId}`} className="grid size-9 place-items-center rounded-full text-coral hover:bg-coral/8 disabled:opacity-50">{busyDeleteId === registration.registrationId ? <LoaderCircle size={14} className="animate-spin"/> : <Trash2 size={15}/>}</button></div>
        </article>)}</div>}
        {pageInfo && pageInfo.totalPages > 1 && <div className="flex items-center justify-between border-t border-ink/8 px-5 py-4"><p className="text-xs text-ink/55">Page {page + 1} of {pageInfo.totalPages}</p><div className="flex gap-2"><button type="button" disabled={pageInfo.first || loading} onClick={() => { setLoading(true); setPage((value) => Math.max(0, value - 1)); }} aria-label="Previous page" className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"><ArrowLeft size={15}/></button><button type="button" disabled={pageInfo.last || loading} onClick={() => { setLoading(true); setPage((value) => value + 1); }} aria-label="Next page" className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"><ArrowRight size={15}/></button></div></div>}
      </section>
    </div>
  );
}
