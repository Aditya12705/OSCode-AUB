import { apiRequest, ApiError } from "./client";
import { apiRoutes } from "./routes";
import type { ApplicationUser } from "./types";

export function getCurrentApplicationUser() {
  return apiRequest<ApplicationUser>(apiRoutes.currentUser);
}

export async function getOrProvisionCurrentUser(): Promise<ApplicationUser> {
  try {
    return await getCurrentApplicationUser();
  } catch (error) {
    if (!(error instanceof ApiError) || ![403, 404].includes(error.status)) throw error;
  }

  // The API resolves roles from the database, so no token refresh is needed.
  return apiRequest<ApplicationUser>(apiRoutes.currentUser, { method: "POST" });
}
