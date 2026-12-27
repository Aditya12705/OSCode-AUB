import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ segments: string[] }> };

async function proxyAdminUserRequest(request: NextRequest, context: RouteContext) {
  const { segments } = await context.params;
  const path = segments.map((segment) => encodeURIComponent(segment)).join("/");
  return proxyBackendRequest(request, `/api/admin/users/${path}`);
}

export const GET = proxyAdminUserRequest;
export const POST = proxyAdminUserRequest;
export const PATCH = proxyAdminUserRequest;
export const DELETE = proxyAdminUserRequest;
