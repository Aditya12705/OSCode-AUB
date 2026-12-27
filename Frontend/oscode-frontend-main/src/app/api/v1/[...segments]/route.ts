import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ segments: string[] }> };

async function proxyToBackend(request: NextRequest, context: RouteContext) {
  const { segments } = await context.params;
  const path = segments.map((segment) => encodeURIComponent(segment)).join("/");
  return proxyBackendRequest(request, `/api/v1/${path}`);
}

export const GET = proxyToBackend;
export const POST = proxyToBackend;
export const PATCH = proxyToBackend;
export const DELETE = proxyToBackend;
