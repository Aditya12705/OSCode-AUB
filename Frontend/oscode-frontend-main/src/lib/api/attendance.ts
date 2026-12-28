import { expandQr } from "@/features/attendance/qr-wire";
import { ApiError, apiRequest } from "./client";
import { adminApiRequest } from "@/features/admin/admin-api";

export type AttendanceStatus = "PRESENT";

export type UserEventAttendance = {
  attendanceId: number;
  eventId: number;
  eventTitle: string;
  eventDate: string;
  markedAt: string;
  status: AttendanceStatus;
};

export type AttendanceMarkResult = {
  message: string;
  attendanceId: number;
  markedAt: string;
  status: AttendanceStatus;
  alreadyMarked: boolean;
};

export type AttendanceSession = {
  code?: string | null;
  sessionId: string;
  eventId: number;
  active: boolean;
  token: string;
  tokenIssuedAt: string;
  tokenExpiresAt: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminAttendanceRecord = {
  attendanceId: number;
  userId: string;
  studentName: string;
  email: string;
  enrollmentNumber: string;
  markedAt: string;
  status: AttendanceStatus;
};

export type AdminAttendancePage = {
  content: AdminAttendanceRecord[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type AttendanceSummary = {
  totalConfirmedRegistrations: number;
  totalPresent: number;
  totalNotPresent: number;
};

export type PersonalQrScanResult = {
  message: string;
  studentName: string;
  photoUrl: string | null;
  markedAt: string;
  alreadyMarked: boolean;
};

export type AdminAttendanceQuery = {
  page?: number;
  size?: number;
  search?: string;
};

export function scanAttendance(token: string) {
  return apiRequest<AttendanceMarkResult>("/api/attendance/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: expandQr(token) }),
  });
}

export async function getMyEventAttendance(eventId: number) {
  try {
    const attendance = await apiRequest<UserEventAttendance | undefined>(`/api/attendance/me/${encodeURIComponent(eventId)}`);
    return attendance ?? null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

const adminEventAttendance = (eventId: number) => `/api/admin/events/${encodeURIComponent(eventId)}/attendance`;

function withQuery(path: string, query: AdminAttendanceQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const suffix = params.toString();
  return suffix ? `${path}?${suffix}` : path;
}

export function createOrGetAttendanceSession(eventId: number) {
  return adminApiRequest<AttendanceSession>(`${adminEventAttendance(eventId)}/session`, { method: "POST" });
}

export function getCurrentAttendanceToken(eventId: number) {
  return adminApiRequest<AttendanceSession>(`${adminEventAttendance(eventId)}/session/current`);
}

export function setAttendanceSessionActive(eventId: number, active: boolean) {
  return adminApiRequest<unknown>(`${adminEventAttendance(eventId)}/session/settings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ active }),
  });
}

export function scanPersonalQr(eventId: number, token: string) {
  return adminApiRequest<PersonalQrScanResult>(`${adminEventAttendance(eventId)}/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
}

export function getAdminEventAttendance(eventId: number, query: AdminAttendanceQuery = {}) {
  return adminApiRequest<AdminAttendancePage>(withQuery(adminEventAttendance(eventId), query));
}

export function getAdminEventAttendanceSummary(eventId: number) {
  return adminApiRequest<AttendanceSummary>(`${adminEventAttendance(eventId)}/summary`);
}

export function markStudentPresent(eventId: number, userId: string) {
  return adminApiRequest<AttendanceMarkResult>(`${adminEventAttendance(eventId)}/${encodeURIComponent(userId)}`, { method: "POST" });
}

export function deleteEventAttendance(eventId: number, attendanceId: number) {
  return adminApiRequest<void>(`${adminEventAttendance(eventId)}/${encodeURIComponent(attendanceId)}`, { method: "DELETE" });
}
