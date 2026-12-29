import type { AcademicOption, UserProfile } from "@/lib/api/types";
import type { ProfileEventHistory, ProfileRegistrationItem } from "@/lib/api/profile-events";
import { DEMO_EVENT_IDS, getDemoEvent } from "@/lib/demo-events";

export const DEMO_PROFILE: UserProfile = {
  userId: "demo-user",
  fullName: "Demo Student",
  enrollmentNumber: "AUB20260001",
  phoneNumber: "",
  avatarUrl: null,
  course: { id: 1, name: "B.Tech", parentId: null },
  department: { id: 1, name: "Computer Science & Engineering", parentId: 1 },
  specialization: null,
  academicYear: { id: 1, name: "2nd Year", parentId: null },
  createdAt: "2026-01-15T10:00:00.000Z",
};

export const DEMO_ACADEMIC_OPTIONS = {
  courses: [
    { id: 1, name: "B.Tech", parentId: null },
    { id: 2, name: "B.Sc", parentId: null },
  ] as AcademicOption[],
  departments: [
    { id: 1, name: "Computer Science & Engineering", parentId: 1 },
    { id: 2, name: "Electronics & Communication", parentId: 1 },
    { id: 3, name: "Biotechnology", parentId: 1 },
    { id: 4, name: "Embedded System & VLSI", parentId: 1 },
    { id: 5, name: "Electrical & Electronics Engineering", parentId: 1 },
    { id: 6, name: "Other", parentId: 1 },
  ] as AcademicOption[],
  years: [
    { id: 1, name: "2nd Year", parentId: null },
    { id: 2, name: "3rd Year", parentId: null },
  ] as AcademicOption[],
};

function demoItem(eventId: number, attended: boolean | null): ProfileRegistrationItem | null {
  const event = getDemoEvent(eventId);
  if (!event) return null;
  return {
    event,
    registration: {
      registrationId: eventId,
      eventId,
      eventTitle: event.title,
      eventStartAt: event.startAt,
      registeredAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      status: "CONFIRMED",
    },
    attended,
  };
}

export function getDemoProfileHistory(): ProfileEventHistory {
  const upcoming = [
    demoItem(DEMO_EVENT_IDS.upcoming, null),
    demoItem(DEMO_EVENT_IDS.cancelled, null),
  ].filter((item): item is ProfileRegistrationItem => Boolean(item));
  const past = [
    demoItem(DEMO_EVENT_IDS.past, true),
    demoItem(DEMO_EVENT_IDS.pastOlder, false),
  ].filter((item): item is ProfileRegistrationItem => Boolean(item));
  return { upcoming, past, failed: 0 };
}
