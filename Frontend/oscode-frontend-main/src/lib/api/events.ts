import { ApiError } from "./client";
import type { ProblemDetails } from "./types";
import type { EventCreateInput, EventInput, EventPage, EventStatus, EventSpeaker, EventSpeakerInput, OsCodeEvent } from "./event-types";
import { adminApiRequest } from "@/features/admin/admin-api";
import { getDemoEvent, getDemoEvents, isDemoEventId, isDemoMode } from "@/lib/demo-events";

async function publicEventRequest<T>(path: string): Promise<T> {
  let response: Response | null = null;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const next = await fetch(path, {
        cache: "default",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (next.status >= 500 && attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
      response = next;
      break;
    } catch (error) {
      lastError = error;
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  if (!response) {
    if (lastError instanceof Error) {
      throw new Error("The OSCode event service could not be reached. Check your connection and try again.");
    }
    throw new Error("The OSCode event service could not be reached. Check your connection and try again.");
  }
  if (!response.ok) {
    let problem: ProblemDetails = {};
    try {
      problem = await response.json() as ProblemDetails;
    } catch {
      // Use the status based fallback when the backend did not send JSON.
    }
    throw new ApiError(problem.detail || problem.message || problem.title || "Events could not be loaded.", response.status, problem.code, problem.errors);
  }
  return await response.json() as T;
}

export async function getPublicEvents(page = 0, size = 20): Promise<EventPage> {
  if (isDemoMode()) {
    const all = getDemoEvents();
    const start = page * size;
    const content = all.slice(start, start + size);
    return {
      content,
      page,
      size,
      totalElements: all.length,
      totalPages: Math.max(1, Math.ceil(all.length / size)),
      first: page === 0,
      last: start + size >= all.length,
    };
  }
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  return publicEventRequest<EventPage>(`/api/events?${params}`);
}

export async function getPublicEvent(eventId: number): Promise<OsCodeEvent> {
  if (isDemoMode() && isDemoEventId(eventId)) {
    const demoEvent = getDemoEvent(eventId);
    if (demoEvent) return demoEvent;
  }
  return publicEventRequest<OsCodeEvent>(`/api/events/${encodeURIComponent(eventId)}`);
}

export async function getAllPublicEvents() {
  const events: OsCodeEvent[] = [];
  let page = 0;
  while (true) {
    const result = await getPublicEvents(page, 100);
    events.push(...result.content);
    if (result.last || result.content.length === 0) return events;
    page += 1;
  }
}

export type AdminEventListQuery = {
  page?: number;
  size?: number;
  sortBy?: "eventId" | "title" | "startAt" | "endAt" | "createdAt" | "updatedAt" | "status";
  sortOrder?: "ASC" | "DESC";
  status?: EventStatus;
};

const adminEvents = "/api/admin/events";
const eventPath = (eventId: number) => `${adminEvents}/${encodeURIComponent(eventId)}`;
const speakerPath = (eventId: number) => `${eventPath(eventId)}/speakers`;

export function getAdminEvents(query: AdminEventListQuery = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value));
  return adminApiRequest<EventPage>(`${adminEvents}?${params}`);
}

export async function getAllAdminEvents() {
  const events: OsCodeEvent[] = [];
  let page = 0;
  while (true) {
    const result = await getAdminEvents({ page, size: 100, sortBy: "startAt", sortOrder: "DESC" });
    events.push(...result.content);
    if (result.last || result.content.length === 0) return events;
    page += 1;
  }
}

export function getAdminEvent(eventId: number) {
  return adminApiRequest<OsCodeEvent>(eventPath(eventId));
}

function eventForm(input: EventInput, banner?: File, images: File[] = []) {
  const form = new FormData();
  form.append("event", new Blob([JSON.stringify(input)], { type: "application/json" }), "event.json");
  if (banner) form.append("banner", banner);
  for (const image of images) form.append("images", image);
  return form;
}

export function createAdminEvent(input: EventCreateInput, banner?: File, images: File[] = []) {
  return adminApiRequest<OsCodeEvent>(adminEvents, { method: "POST", body: eventForm(input, banner, images) });
}

export function replaceAdminEvent(eventId: number, input: EventInput, banner?: File, images: File[] = []) {
  return adminApiRequest<OsCodeEvent>(eventPath(eventId), { method: "PUT", body: eventForm(input, banner, images) });
}

function eventAction(eventId: number, action: "publish" | "unpublish" | "completed" | "cancel") {
  return adminApiRequest<OsCodeEvent>(`${eventPath(eventId)}/${action}`, { method: "PATCH" });
}

export const publishAdminEvent = (eventId: number) => eventAction(eventId, "publish");
export const unpublishAdminEvent = (eventId: number) => eventAction(eventId, "unpublish");
export const completeAdminEvent = (eventId: number) => eventAction(eventId, "completed");
export const cancelAdminEvent = (eventId: number) => eventAction(eventId, "cancel");

export function deleteAdminEvent(eventId: number) {
  return adminApiRequest<void>(eventPath(eventId), { method: "DELETE" });
}

export function getAdminEventSpeakers(eventId: number) {
  return adminApiRequest<EventSpeaker[]>(speakerPath(eventId));
}

export function getAdminEventSpeaker(eventId: number, speakerId: number) {
  return adminApiRequest<EventSpeaker>(`${speakerPath(eventId)}/${encodeURIComponent(speakerId)}`);
}

function speakerForm(input: EventSpeakerInput, image?: File) {
  const form = new FormData();
  form.append("speaker", new Blob([JSON.stringify(input)], { type: "application/json" }), "speaker.json");
  if (image) form.append("image", image);
  return form;
}

export function createAdminEventSpeaker(eventId: number, input: EventSpeakerInput, image?: File) {
  return adminApiRequest<EventSpeaker>(speakerPath(eventId), { method: "POST", body: speakerForm(input, image) });
}

export function replaceAdminEventSpeaker(eventId: number, speakerId: number, input: EventSpeakerInput, image?: File) {
  return adminApiRequest<EventSpeaker>(`${speakerPath(eventId)}/${encodeURIComponent(speakerId)}`, { method: "PUT", body: speakerForm(input, image) });
}

export function deleteAdminEventSpeaker(eventId: number, speakerId: number) {
  return adminApiRequest<void>(`${speakerPath(eventId)}/${encodeURIComponent(speakerId)}`, { method: "DELETE" });
}
