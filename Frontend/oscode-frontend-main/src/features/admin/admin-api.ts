"use client";

import { ApiError, apiRequest } from "@/lib/api/client";
import { demoAdminRequest } from "@/lib/admin-demo";

export async function adminApiRequest<T>(path: string, init?: RequestInit) {
  const demo = await demoAdminRequest<T>(path, init);
  if (demo !== null) return demo;
  try {
    return await apiRequest<T>(path, init);
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status) && typeof window !== "undefined") {
      window.dispatchEvent(new Event("oscode-admin-access-lost"));
    }
    throw error;
  }
}
