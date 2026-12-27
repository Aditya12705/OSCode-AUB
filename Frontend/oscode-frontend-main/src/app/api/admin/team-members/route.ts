import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

export function GET(request: NextRequest) {
  return proxyBackendRequest(request, "/api/admin/team-members");
}

export function POST(request: NextRequest) {
  return proxyBackendRequest(request, "/api/admin/team-members");
}
