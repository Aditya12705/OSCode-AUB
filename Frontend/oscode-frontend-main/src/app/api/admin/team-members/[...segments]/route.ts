import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ segments: string[] }> };

async function proxyTeamMemberRequest(request: NextRequest, context: RouteContext) {
  const { segments } = await context.params;
  const path = segments.map((segment) => encodeURIComponent(segment)).join("/");
  return proxyBackendRequest(request, `/api/admin/team-members/${path}`);
}

export const GET = proxyTeamMemberRequest;
export const POST = proxyTeamMemberRequest;
export const PUT = proxyTeamMemberRequest;
export const PATCH = proxyTeamMemberRequest;
export const DELETE = proxyTeamMemberRequest;
