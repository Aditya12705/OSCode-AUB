import { ApiError } from "./client";
import type { OsCodeEvent } from "./event-types";
import { getAllPublicEvents } from "./events";
import { getMyEventRegistration, type UserEventRegistration } from "./registrations";
import { getMyEventAttendance } from "./attendance";

export type ProfileRegistrationItem = {
  event: OsCodeEvent;
  registration: UserEventRegistration;
  attended: boolean | null;
};

export type ProfileEventHistory = {
  upcoming: ProfileRegistrationItem[];
  past: ProfileRegistrationItem[];
  failed: number;
};

export async function getMyEventHistory(
  nowMs = Date.now(),
): Promise<ProfileEventHistory> {
  const events = await getAllPublicEvents();
  const settled = await Promise.allSettled(
    events.map(async (event): Promise<ProfileRegistrationItem | null> => {
      let registration: UserEventRegistration;
      try {
        registration = await getMyEventRegistration(event.eventId);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
      const end = Date.parse(event.endAt);
      const isPast =
        event.status === "COMPLETED" || (Number.isFinite(end) && end < nowMs);
      let attended: boolean | null = null;
      if (isPast) {
        try {
          attended = Boolean(await getMyEventAttendance(event.eventId));
        } catch {
          attended = null;
        }
      }
      return { event, registration, attended };
    }),
  );

  const items: ProfileRegistrationItem[] = [];
  let failed = 0;
  for (const result of settled) {
    if (result.status === "fulfilled") {
      if (result.value) items.push(result.value);
    } else {
      failed += 1;
    }
  }

  const isPastItem = (item: ProfileRegistrationItem) => {
    const end = Date.parse(item.event.endAt);
    return (
      item.event.status === "COMPLETED" ||
      (Number.isFinite(end) && end < nowMs)
    );
  };

  return {
    upcoming: items
      .filter((item) => !isPastItem(item))
      .sort(
        (a, b) =>
          Date.parse(a.event.startAt) - Date.parse(b.event.startAt),
      ),
    past: items
      .filter(isPastItem)
      .sort(
        (a, b) =>
          Date.parse(b.event.startAt) - Date.parse(a.event.startAt),
      ),
    failed,
  };
}
