"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Download, LoaderCircle, RefreshCw, Search, Trash2, UserCheck, Users } from "lucide-react";
import { getAllAdminEvents } from "@/lib/api/events";
import { getAllAdminUsers, getAdminUsers, type AdminUserEntry } from "@/lib/api/admin-users";
import type { OsCodeEvent } from "@/lib/api/event-types";
import { deleteEventAttendance, getAdminEventAttendance, getAdminEventAttendanceSummary, markStudentPresent, type AdminAttendancePage, type AdminAttendanceRecord, type AttendanceSummary } from "@/lib/api/attendance";
import { AttendanceSessionPanel } from "@/features/attendance/attendance-session-panel";
import { useNowMs } from "@/lib/use-now";
import * as XLSX from "xlsx";
import { AdminQrScanPanel } from "./admin-qr-scan-panel";

const inputClass = "min-h-11 rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15 disabled:opacity-60";

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function Metric({ label, value, icon }: { label: string; value: number | null; icon: React.ReactNode }) {
  return <div className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-4"><span className="grid size-9 place-items-center rounded-[var(--radius-card)] bg-mint/15 text-ink">{icon}</span><p className="mt-4 font-display text-3xl font-bold">{value === null ? "—" : value.toLocaleString("en-IN")}</p><p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">{label}</p></div>;
}

function StatusPill() {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/15 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.1em] text-ink"><CheckCircle2 size={12}/> Present</span>;
}

export function AdminAttendanceWorkspace() {
  const [events, setEvents] = useState<OsCodeEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [eventsRevision, setEventsRevision] = useState(0);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [rows, setRows] = useState<AdminAttendanceRecord[]>([]);
  const [pageInfo, setPageInfo] = useState<AdminAttendancePage | null>(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [search, setSearch] = useState("");
  const [revision, setRevision] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [personQuery, setPersonQuery] = useState("");
  const [personResults, setPersonResults] = useState<AdminUserEntry[]>([]);
  const [personLoading, setPersonLoading] = useState(false);
  const [personError, setPersonError] = useState<string | null>(null);
  const [personSearched, setPersonSearched] = useState(false);
  const [markingUserId, setMarkingUserId] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);
  const nowMs = useNowMs(60000);
  const effectiveNow = nowMs ?? 0;
  const [deleteLoadingId, setDeleteLoadingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    void getAllAdminEvents().then((result) => {
      if (active) {
        setEvents(result);
        setEventsError(null);
      }
    }).catch((cause: unknown) => {
      if (active) setEventsError(cause instanceof Error ? cause.message : "Events could not be loaded.");
    }).finally(() => {
      if (active) setEventsLoading(false);
    });
    return () => { active = false; };
  }, [eventsRevision]);

  useEffect(() => {
    if (selectedEventId === null) return;
    let active = true;
    const timer = setTimeout(() => {
      void getAdminEventAttendance(selectedEventId, { page, size, search: search.trim() || undefined }).then((result) => {
        if (!active) return;
        setRows(result.content);
        setPageInfo(result);
        setListError(null);
      }).catch((cause: unknown) => {
        if (active) setListError(cause instanceof Error ? cause.message : "Attendance records could not be loaded.");
      }).finally(() => {
        if (active) setListLoading(false);
      });
    }, search.trim() ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [page, revision, search, selectedEventId, size]);

  useEffect(() => {
    if (selectedEventId === null) return;
    let active = true;
    void getAdminEventAttendanceSummary(selectedEventId).then((result) => {
      if (active) {
        setSummary(result);
        setSummaryError(null);
      }
    }).catch((cause: unknown) => {
      if (active) setSummaryError(cause instanceof Error ? cause.message : "Attendance summary could not be loaded.");
    }).finally(() => {
      if (active) setSummaryLoading(false);
    });
    return () => { active = false; };
  }, [revision, selectedEventId]);

  function chooseEvent(value: string) {
    const eventId = value ? Number(value) : null;
    setSelectedEventId(eventId);
    setRows([]);
    setPageInfo(null);
    setSummary(null);
    setPage(0);
    setSearch("");
    setListLoading(eventId !== null);
    setSummaryLoading(eventId !== null);
    setListError(null);
    setSummaryError(null);
    setFeedback(null);
  }

  function refreshAttendance() {
    if (selectedEventId === null) return;
    setListLoading(true);
    setSummaryLoading(true);
    setListError(null);
    setSummaryError(null);
    setRevision((current) => current + 1);
  }

  async function searchPeople(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = personQuery.trim();
    if (!value) {
      setPersonResults([]);
      setPersonSearched(false);
      setPersonError(null);
      return;
    }
    setPersonLoading(true);
    setPersonError(null);
    setPersonSearched(true);
    try {
      const result = await getAdminUsers({ search: value, page: 0, size: 8 });
      setPersonResults(result.content);
    } catch (cause) {
      setPersonResults([]);
      setPersonError(
        cause instanceof Error ? cause.message : "Members could not be searched.",
      );
    } finally {
      setPersonLoading(false);
    }
  }

  async function markPerson(entry: AdminUserEntry) {
    if (selectedEventId === null) return;
    setMarkingUserId(entry.user.id);
    setFeedback(null);
    const displayName = entry.profile?.fullName || entry.user.email;
    try {
      const result = await markStudentPresent(selectedEventId, entry.user.id);
      setFeedback({
        kind: "success",
        message: result.alreadyMarked
          ? `${displayName} is already marked present.`
          : `${displayName} marked present.`,
      });
      refreshAttendance();
    } catch (cause) {
      setFeedback({
        kind: "error",
        message:
          cause instanceof Error
            ? cause.message
            : "Attendance could not be marked.",
      });
    } finally {
      setMarkingUserId(null);
    }
  }

  async function exportAttendance(csv = false) {
    if (selectedEventId === null || !selectedEvent) return;
    setExportLoading(true);
    setFeedback(null);
    try {
      const records: AdminAttendanceRecord[] = [];
      let attendancePage = 0;
      while (true) {
        const result = await getAdminEventAttendance(selectedEventId, {
          page: attendancePage,
          size: 100,
        });
        records.push(...result.content);
        if (result.last || result.content.length === 0) break;
        attendancePage += 1;
      }

      if (records.length === 0) {
        setFeedback({ kind: "error", message: "No attendees to export for this event." });
        return;
      }

      const members = await getAllAdminUsers();
      const byUserId = new Map(members.map((entry) => [entry.user.id, entry]));
      const rows = records.map((record) => {
        const member = byUserId.get(record.userId);
        const profile = member?.profile ?? null;
        return {
          Name: record.studentName || profile?.fullName || "",
          "Enrollment Number": record.enrollmentNumber || profile?.enrollmentNumber || "",
          "College Email": profile?.collegeEmail || record.email || member?.user.email || "",
          Branch: profile?.department.name || "",
          Course: profile?.course.name || "",
          Year: profile?.academicYear?.name || "",
          Status: record.status,
          "Check-in (IST)": record.markedAt,
        };
      });

      if (csv) {
        const quote = (v: string) => {
          const safe = /^[\s]*[=+@-]/.test(v) ? "'" + v : v;
          return '"' + safe.replaceAll('"', '""') + '"';
        };
        const body = [Object.keys(rows[0]), ...rows.map(row => Object.values(row))]
          .map(row => row.map(quote).join(",")).join("\r\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(["\uFEFF", body], { type: "text/csv;charset=utf-8" }));
        a.download = "attendance-" + selectedEventId + ".csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        setFeedback({kind:"success", message: "Exported " + rows.length + " attendees to CSV."});
        return;
      }
      const sheet = XLSX.utils.json_to_sheet(rows, {
        header: ["Name", "Enrollment Number", "College Email", "Branch", "Course"],
      });
      sheet["!cols"] = [
        { wch: 28 },
        { wch: 32 },
        { wch: 30 },
        { wch: 20 },
      ];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "Attendees");
      const safeTitle = selectedEvent.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 48) || `event-${selectedEventId}`;
      XLSX.writeFile(workbook, `attendees-${safeTitle}.xlsx`);
      setFeedback({ kind: "success", message: `Exported ${records.length} attendee${records.length === 1 ? "" : "s"} to Excel.` });
    } catch (cause) {
      setFeedback({
        kind: "error",
        message: cause instanceof Error ? cause.message : "Attendance could not be exported.",
      });
    } finally {
      setExportLoading(false);
    }
  }

  async function removeAttendance(record: AdminAttendanceRecord) {
    if (selectedEventId === null || !window.confirm(`Delete the attendance record for ${record.studentName}?`)) return;
    setDeleteLoadingId(record.attendanceId);
    setFeedback(null);
    try {
      await deleteEventAttendance(selectedEventId, record.attendanceId);
      setFeedback({ kind: "success", message: `Attendance for ${record.studentName} was deleted.` });
      if (rows.length === 1 && page > 0) setPage((current) => current - 1);
      refreshAttendance();
    } catch (cause) {
      setFeedback({ kind: "error", message: cause instanceof Error ? cause.message : "Attendance could not be deleted." });
    } finally {
      setDeleteLoadingId(null);
    }
  }

  const selectedEvent = events.find((event) => event.eventId === selectedEventId);
  const selectedEventEnd = selectedEvent ? Date.parse(selectedEvent.endAt) : NaN;
  const selectedEventDone = Boolean(
    selectedEvent &&
      (selectedEvent.status === "COMPLETED" ||
        (Number.isFinite(selectedEventEnd) && selectedEventEnd < effectiveNow)),
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">Admin workspace</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight">Attendance management</h2><p className="mt-2 max-w-2xl text-sm text-ink/60">Open a live event session, mark attendance, and review the event record.</p></div><button type="button" disabled={eventsLoading} onClick={() => { setEventsLoading(true); setEventsError(null); setEventsRevision((current) => current + 1); }} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/12 bg-[var(--color-raised)] px-4 text-xs font-bold disabled:opacity-50"><RefreshCw size={14} className={eventsLoading ? "animate-spin" : ""}/> Refresh events</button></section>

      <section className="flex flex-wrap items-end gap-4 rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-4 sm:p-5">
        <label className="grid min-w-64 flex-1 gap-1.5 text-xs font-semibold text-ink/60">Select event<select value={selectedEventId ?? ""} onChange={(event) => chooseEvent(event.target.value)} disabled={eventsLoading || Boolean(eventsError)} className={`${inputClass} w-full`}><option value="">{eventsLoading ? "Loading events..." : "Choose an event"}</option>{events.map((event) => <option key={event.eventId} value={event.eventId}>{event.title} - ID {event.eventId} - {event.status}</option>)}</select></label>
        {selectedEvent && <div className="min-h-11 rounded-[var(--radius-card)] bg-[var(--color-raised)] px-4 py-2.5 text-sm"><span className="text-xs font-semibold text-ink/45">Selected</span><p className="font-semibold">{selectedEvent.title}</p></div>}
        {selectedEvent && <button type="button" disabled={exportLoading}
          onClick={() => void exportAttendance(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime px-4 text-sm font-bold text-ink"><Download size={15}/> Download CSV</button>}
        {selectedEventDone && (
          <button
            type="button"
            disabled={exportLoading}
            onClick={() => void exportAttendance()}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-card)] bg-ink px-4 text-sm font-bold text-[var(--color-text)] hover:bg-violet-deep disabled:opacity-50"
          >
            {exportLoading ? <LoaderCircle size={15} className="animate-spin" /> : <Download size={15} />}
            {exportLoading ? "Preparing Excel..." : "Download Excel"}
          </button>
        )}
        {eventsError && <p role="alert" className="w-full text-sm text-coral">{eventsError}</p>}
      </section>

      {selectedEventId === null ? <section className="grid min-h-52 place-items-center rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-[var(--color-raised)] p-8 text-center"><div><span className="mx-auto grid size-12 place-items-center rounded-[var(--radius-card)] bg-mint/15 text-ink"><Users size={22}/></span><h3 className="mt-4 font-display text-xl font-bold">Choose an event to begin</h3><p className="mt-2 max-w-md text-sm text-ink/55">The session QR, attendance summary, student check-ins, and manual actions appear for the selected event.</p></div></section> : <>
        {selectedEvent && <AttendanceSessionPanel key={selectedEventId} eventId={selectedEventId} eventStatus={selectedEvent.status}/>}

        <AdminQrScanPanel eventId={selectedEventId} onMarked={refreshAttendance} />

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {!selectedEvent?.walkIn && <Metric label="Confirmed registrations" value={summary?.totalConfirmedRegistrations ?? null} icon={<Users size={17}/>}/>}
          <Metric label="Present" value={summary?.totalPresent ?? null} icon={<UserCheck size={17}/>}/>
          {!selectedEvent?.walkIn && <Metric label="Not present" value={summary?.totalNotPresent ?? null} icon={<Clock3 size={17}/>}/>}
        </section>
        {summaryLoading && <p role="status" className="text-xs text-ink/50">Refreshing event summary...</p>}
        {summaryError && <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral"><p role="alert">{summaryError}</p><button type="button" onClick={refreshAttendance} className="font-bold underline">Retry</button></div>}

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(16rem,.7fr)_minmax(0,1.3fr)]">
          <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-deep">Manual check-in</p>
            <h3 className="mt-2 font-display text-xl font-bold">Find a student</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/60">Search by name or enrollment number, then mark the right person present.</p>
            <form onSubmit={searchPeople} className="mt-5 flex items-end gap-2">
              <label className="grid min-w-0 flex-1 gap-1.5 text-xs font-semibold text-ink/60">
                Name or enrollment number
                <input
                  className={`${inputClass} w-full`}
                  value={personQuery}
                  onChange={(event) => setPersonQuery(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="e.g. Aarav or AUB20260001"
                />
              </label>
              <button
                type="submit"
                disabled={personLoading || !personQuery.trim()}
                aria-label="Search members"
                className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-card)] bg-ink text-[var(--color-text)] hover:bg-violet-deep disabled:cursor-wait disabled:opacity-50"
              >
                {personLoading ? <LoaderCircle size={17} className="animate-spin" /> : <Search size={17} />}
              </button>
            </form>
            {personError && <p role="alert" className="mt-3 text-sm text-coral">{personError}</p>}
            {personLoading && <p role="status" className="mt-4 text-xs text-ink/50">Searching members...</p>}
            {!personLoading && personSearched && personResults.length === 0 && !personError && (
              <p className="mt-4 rounded-[var(--radius-card)] bg-[var(--color-raised)] p-3 text-sm text-ink/55">No members matched that search.</p>
            )}
            {personResults.length > 0 && (
              <div className="mt-4 divide-y divide-ink/8 rounded-[var(--radius-card)] border border-ink/10">
                {personResults.map((entry) => {
                  const name = entry.profile?.fullName || "No profile yet";
                  const busy = markingUserId === entry.user.id;
                  return (
                    <div key={entry.user.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{name}</p>
                        <p className="mt-0.5 truncate text-xs text-ink/55">
                          {entry.user.email}
                          {entry.profile?.enrollmentNumber ? ` · ${entry.profile.enrollmentNumber}` : ""}
                        </p>
                        {entry.user.accountStatus === "DISABLED" && (
                          <p className="mt-1 text-xs font-semibold text-coral">Account disabled</p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={markingUserId !== null || entry.user.accountStatus === "DISABLED"}
                        onClick={() => void markPerson(entry)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-xs font-bold text-[var(--color-text)] hover:bg-violet-deep disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {busy ? <LoaderCircle size={14} className="animate-spin" /> : <UserCheck size={14} />}
                        Mark present
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 px-5 py-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/45">Check-in records</p><h3 className="mt-1 font-display text-lg font-bold">{pageInfo ? `${pageInfo.totalElements} present` : "Attendance"}</h3></div><div className="flex items-center gap-2"><label className="relative"><span className="sr-only">Search attendance by name, email, or enrollment number</span><Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink/40"/><input className={`${inputClass} min-h-9 w-56 pl-9 text-xs`} value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); setListLoading(true); }} maxLength={100} placeholder="Search attendee"/></label><label className="sr-only" htmlFor="attendance-page-size">Records per page</label><select id="attendance-page-size" className={`${inputClass} min-h-9`} value={size} onChange={(event) => { setSize(Number(event.target.value)); setPage(0); setListLoading(true); }}><option value={20}>20</option><option value={50}>50</option><option value={100}>100</option></select><button type="button" onClick={refreshAttendance} disabled={listLoading || summaryLoading} aria-label="Refresh attendance" className="grid size-10 place-items-center rounded-full border border-ink/12 disabled:opacity-50"><RefreshCw size={15} className={listLoading ? "animate-spin" : ""}/></button></div></div>
            {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`border-b px-5 py-3 text-sm ${feedback.kind === "error" ? "border-coral/20 bg-coral/8 text-coral" : "border-mint/20 bg-mint/8 text-ink"}`}>{feedback.message}</p>}
            {listError && <div className="border-b border-coral/20 bg-coral/8 px-5 py-3 text-sm text-coral"><p role="alert">{listError}</p><button type="button" onClick={refreshAttendance} className="mt-1 font-bold underline">Retry</button></div>}
            {listLoading && rows.length === 0 ? <p role="status" className="px-5 py-12 text-center text-sm text-ink/55"><LoaderCircle size={17} className="mx-auto mb-2 animate-spin"/>Loading attendance records...</p> : rows.length === 0 && !listError ? <div className="px-5 py-12 text-center"><p className="font-display text-xl font-bold">No attendance recorded</p><p className="mt-2 text-sm text-ink/55">Records appear here after a student scans the current QR or an admin marks them present.</p></div> : <div className="divide-y divide-ink/8">{rows.map((record) => <article key={record.attendanceId} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,.8fr)_auto] sm:items-center"><div className="min-w-0"><p className="truncate font-display text-base font-bold">{record.studentName}</p><p className="mt-1 truncate text-xs text-ink/55">{record.email} · {record.enrollmentNumber}</p></div><div className="flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-1.5 text-xs text-ink/60"><Clock3 size={13}/>{formatDate(record.markedAt)}</span><StatusPill/></div><button type="button" disabled={deleteLoadingId !== null} onClick={() => void removeAttendance(record)} aria-label={`Delete attendance record for ${record.studentName}`} className="grid size-9 place-items-center rounded-full text-coral hover:bg-coral/8 disabled:opacity-50 sm:justify-self-end">{deleteLoadingId === record.attendanceId ? <LoaderCircle size={15} className="animate-spin"/> : <Trash2 size={15}/>}</button></article>)}</div>}
            {pageInfo && pageInfo.totalPages > 1 && <div className="flex items-center justify-between border-t border-ink/8 px-5 py-4"><p className="text-xs text-ink/55">Page {page + 1} of {pageInfo.totalPages}</p><div className="flex gap-2"><button type="button" disabled={pageInfo.first || listLoading} onClick={() => { setListLoading(true); setPage((current) => Math.max(0, current - 1)); }} aria-label="Previous attendance page" className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"><ArrowLeft size={15}/></button><button type="button" disabled={pageInfo.last || listLoading} onClick={() => { setListLoading(true); setPage((current) => current + 1); }} aria-label="Next attendance page" className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"><ArrowRight size={15}/></button></div></div>}
          </section>
        </section>
      </>}
    </div>
  );
}
