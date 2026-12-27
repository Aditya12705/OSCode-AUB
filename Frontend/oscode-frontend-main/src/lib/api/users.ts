import { apiRequest, ApiError } from "./client";
import { apiRoutes } from "./routes";
import type { ApplicationUser } from "./types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function getCurrentApplicationUser() {
  return apiRequest<ApplicationUser>(apiRoutes.currentUser);
}

export async function getOrProvisionCurrentUser(): Promise<ApplicationUser> {
  try {
    return await getCurrentApplicationUser();
  } catch (error) {
    if (!(error instanceof ApiError) || ![403, 404].includes(error.status)) throw error;
  }

  let provisionError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await apiRequest<ApplicationUser>(apiRoutes.currentUser, { method: "POST" });
      provisionError = null;
      break;
    } catch (error) {
      provisionError = error;
      const status = error instanceof ApiError ? error.status : undefined;
      if (attempt < 2 && (status === undefined || status >= 500)) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
        continue;
      }
      throw error;
    }
  }
  if (provisionError) throw provisionError;

  const { data, error } = await createSupabaseBrowserClient().auth.refreshSession();
  if (error || !data.session?.access_token) {
    throw new Error("Your account was created, but the sign-in session could not be refreshed. Please sign in again.");
  }

  return getCurrentApplicationUser();
}
