import { Suspense } from "react";
import { PublicEventDetail } from "@/features/events/public-event-detail";
import { EventStateScreen } from "@/features/events/event-state";

export default function EventPage({ params }: { params: Promise<{ eventId: string }> }) {
  return <Suspense fallback={<EventStateScreen tone="loading" title="Loading event…" />}><ResolvedEventPage params={params}/></Suspense>;
}

async function ResolvedEventPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId: eventParam } = await params;
  const eventId = Number(eventParam);
  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return <EventStateScreen tone="error" title="Invalid event link." message="That event address isn’t valid. Head back to the calendar to find the event you’re after." />;
  }
  return <PublicEventDetail eventId={eventId}/>;
}
