import { apiRequest } from "./client";
import { adminApiRequest } from "@/features/admin/admin-api";

export type EventRegistrationStatus = "CONFIRMED";

export type UserEventRegistration = {
  registrationId: number;
  eventId: number;
  eventTitle: string;
  eventStartAt: string;
  registeredAt: string;
  status: EventRegistrationStatus;
};

export type AdminEventRegistration = UserEventRegistration & {
  eventVenue: string;
  userId: string;
  userEmail: string;
};

export type RegistrationPage = {
  content: AdminEventRegistration[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type RegistrationListQuery = {
  page?: number;
  size?: number;
  sortBy?: "registrationId" | "registeredAt" | "status";
  sortOrder?: "ASC" | "DESC";
  eventId?: number;
  status?: EventRegistrationStatus;
};

const userEventRegistrations = (eventId: number) => `/api/events/${encodeURIComponent(eventId)}/registrations`;
const adminRegistrations = "/api/admin/registrations";

function withQuery(path: string, query: RegistrationListQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

export function registerForEvent(eventId: number) {
  return apiRequest<UserEventRegistration>(userEventRegistrations(eventId), { method: "POST" });
}

export function getMyEventRegistration(eventId: number) {
  return apiRequest<UserEventRegistration>(`${userEventRegistrations(eventId)}/me`);
}

export function cancelMyEventRegistration(eventId: number) {
  return apiRequest<void>(`${userEventRegistrations(eventId)}/me`, { method: "DELETE" });
}

export function getAdminRegistrations(query: RegistrationListQuery = {}) {
  return adminApiRequest<RegistrationPage>(withQuery(adminRegistrations, query));
}

export function getAdminEventRegistrations(eventId: number, query: Omit<RegistrationListQuery, "eventId" | "status"> = {}) {
  return adminApiRequest<RegistrationPage>(withQuery(`/api/admin/events/${encodeURIComponent(eventId)}/registrations`, query));
}

export function getAdminRegistration(registrationId: number) {
  return adminApiRequest<AdminEventRegistration>(`${adminRegistrations}/${encodeURIComponent(registrationId)}`);
}

export function deleteAdminRegistration(registrationId: number) {
  return adminApiRequest<void>(`${adminRegistrations}/${encodeURIComponent(registrationId)}`, { method: "DELETE" });
}

