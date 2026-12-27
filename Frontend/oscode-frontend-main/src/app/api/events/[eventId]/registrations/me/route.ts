import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ eventId: string }> };

async function proxyMyRegistrationRequest(request: NextRequest, context: RouteContext) {
  const { eventId } = await context.params;
  return proxyBackendRequest(request, `/api/events/${encodeURIComponent(eventId)}/registrations/me`);
}

export const GET = proxyMyRegistrationRequest;
export const DELETE = proxyMyRegistrationRequest;
