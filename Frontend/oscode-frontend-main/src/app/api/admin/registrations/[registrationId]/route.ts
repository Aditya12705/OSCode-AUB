import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ registrationId: string }> };

async function proxyRegistrationRequest(request: NextRequest, context: RouteContext) {
  const { registrationId } = await context.params;
  return proxyBackendRequest(request, `/api/admin/registrations/${encodeURIComponent(registrationId)}`);
}

export const GET = proxyRegistrationRequest;
export const DELETE = proxyRegistrationRequest;
