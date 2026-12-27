import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

export function POST(request: NextRequest) {
  return proxyBackendRequest(request, "/api/attendance/scan");
}
