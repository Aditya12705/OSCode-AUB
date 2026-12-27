import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

export async function GET(request: NextRequest, context: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await context.params;
  return proxyBackendRequest(request, `/api/events/${encodeURIComponent(eventId)}`);
}
