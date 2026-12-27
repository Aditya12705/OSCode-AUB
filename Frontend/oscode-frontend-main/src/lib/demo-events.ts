import type { OsCodeEvent } from "@/lib/api/event-types";

export const DEMO_EVENT_IDS = {
  upcoming: 900001,
  past: 900002,
  other: 900003,
  full: 900004,
  closed: 900005,
  cancelled: 900006,
  pastOlder: 900007,
  failure: 900008,
} as const;

export function isDemoMode() {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

export function isDemoEventId(eventId: number) {
  return Object.values(DEMO_EVENT_IDS).includes(
    eventId as (typeof DEMO_EVENT_IDS)[keyof typeof DEMO_EVENT_IDS],
  );
}

function isoAt(daysFromNow: number, hour: number, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export function getDemoEvents(): OsCodeEvent[] {
  const now = new Date().toISOString();
  const base = {
    description:
      "A demo event for previewing OSCode event pages, registration states and attendance screens. This is not a real event.",
    venue: "Amity University Bengaluru",
    hostedBy: [{ host_name: "OSCode Demo", img_url: null }],
    hostDescription: "Demo fixture for local preview only.",
    capacity: 60,
    total_registered: 0,
    bannerUrl: null,
    createdBy: "demo",
    speakers: [],
    createdAt: now,
    updatedAt: now,
  } satisfies Partial<OsCodeEvent>;

  const make = (
    eventId: number,
    title: string,
    daysFromNow: number,
    status: OsCodeEvent["status"],
    overrides: Partial<OsCodeEvent> = {},
    durationHours = 2,
  ): OsCodeEvent => ({
    ...base,
    eventId,
    title,
    startAt: isoAt(daysFromNow, 10, 30),
    endAt: isoAt(daysFromNow, 10 + durationHours, 30),
    registrationDeadline: isoAt(daysFromNow - 1, 18, 0),
    status,
    ...overrides,
  });

  return [
    make(DEMO_EVENT_IDS.upcoming, "DEMO: Intro to Open Source", 8, "PUBLISHED", {
      description:
        "A hands-on first step into open source: how issues work, how to open a pull request, and how to ask for review without stress.",
      total_registered: 12,
      capacity: 60,
    }),
    make(DEMO_EVENT_IDS.full, "DEMO: Hands-on Git Workshop", 16, "PUBLISHED", {
      capacity: 10,
      total_registered: 10,
    }),
    make(DEMO_EVENT_IDS.closed, "DEMO: Open Source Career Night", 21, "PUBLISHED", {
      capacity: 50,
      total_registered: 12,
      registrationDeadline: isoAt(-2, 18, 0),
    }),
    make(DEMO_EVENT_IDS.cancelled, "DEMO: Campus Build Meetup", 5, "CANCELLED", {
      capacity: 40,
      total_registered: 0,
    }),
    make(DEMO_EVENT_IDS.failure, "DEMO: Registration failure example", 12, "PUBLISHED", {
      capacity: 30,
      total_registered: 5,
    }),
    make(
      DEMO_EVENT_IDS.other,
      "DEMO: Build Night — Shipping your first open-source contribution with the chapter",
      26,
      "PUBLISHED",
      {
        description: "One evening. One first pull request.",
        capacity: null,
        total_registered: null,
        hostedBy: [],
        hostDescription: null,
        images: [
          "/events/demo-event-1.png",
          "/events/demo-event-2.png",
          "/events/demo-event-3.png",
        ],
      },
    ),
    make(DEMO_EVENT_IDS.past, "DEMO: Open Source Basics — past session", -18, "COMPLETED", {
      capacity: 40,
      total_registered: 40,
    }),
    make(DEMO_EVENT_IDS.pastOlder, "DEMO: First Commit Night — past session", -54, "COMPLETED", {
      capacity: 30,
      total_registered: 25,
    }),
  ];
}

export function getDemoEvent(eventId: number) {
  return getDemoEvents().find((event) => event.eventId === eventId) ?? null;
}
