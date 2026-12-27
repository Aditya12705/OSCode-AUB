import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ segments: string[] }> };

async function proxyAdminEventRequest(request: NextRequest, context: RouteContext) {
  const { segments } = await context.params;
  const path = segments.map((segment) => encodeURIComponent(segment)).join("/");
  return proxyBackendRequest(request, `/api/admin/events/${path}`);
}

export const GET = proxyAdminEventRequest;
export const POST = proxyAdminEventRequest;
export const PUT = proxyAdminEventRequest;
export const PATCH = proxyAdminEventRequest;
export const DELETE = proxyAdminEventRequest;
