import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ segments: string[] }> };

async function proxyProjectRequest(request: NextRequest, context: RouteContext) {
  const { segments } = await context.params;
  const path = segments.map((segment) => encodeURIComponent(segment)).join("/");
  return proxyBackendRequest(request, `/api/admin/projects/${path}`);
}

export const GET = proxyProjectRequest;
export const POST = proxyProjectRequest;
export const PUT = proxyProjectRequest;
export const PATCH = proxyProjectRequest;
export const DELETE = proxyProjectRequest;
