import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";

type RouteContext = { params: Promise<{ segments: string[] }> };

async function proxyGalleryRequest(request: NextRequest, context: RouteContext) {
  const { segments } = await context.params;
  const path = segments.map((segment) => encodeURIComponent(segment)).join("/");
  return proxyBackendRequest(request, `/api/admin/gallery/${path}`);
}

export const GET = proxyGalleryRequest;
export const POST = proxyGalleryRequest;
export const PUT = proxyGalleryRequest;
export const PATCH = proxyGalleryRequest;
export const DELETE = proxyGalleryRequest;
