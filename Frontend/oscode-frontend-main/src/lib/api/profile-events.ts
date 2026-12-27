import { apiRequest } from "./client";
import type { OsCodeEvent } from "./event-types";
import type { UserEventRegistration } from "./registrations";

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
  const items = await apiRequest<ProfileRegistrationItem[]>("/api/v1/profiles/me/registrations");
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
    failed: 0,
  };
}
