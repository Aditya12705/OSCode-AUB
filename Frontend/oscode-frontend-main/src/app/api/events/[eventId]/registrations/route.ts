import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ eventId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const { eventId } = await context.params;
  return proxyBackendRequest(request, `/api/events/${encodeURIComponent(eventId)}/registrations`);
}
