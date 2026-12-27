import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ProblemDetails } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function readProblem(response: Response): Promise<ProblemDetails> {
  const body = await response.text();
  if (!body.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(body);
    if (typeof parsed === "string") return { detail: parsed };
    if (typeof parsed === "object" && parsed !== null) return parsed as ProblemDetails;
    return {};
  } catch {
    return response.headers.get("content-type")?.includes("text/plain") ? { detail: body.trim() } : {};
  }
}

function problemMessage(problem: ProblemDetails, fallback: string) {
  return problem.detail || problem.message || problem.error || problem.title || fallback;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const supabase = createSupabaseBrowserClient();
  const { data: initial, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error("Could not restore the sign-in session.");
  if (!initial.session?.access_token) throw new ApiError("Sign in to continue.", 401, "UNAUTHORIZED");

  const send = (accessToken: string) => {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    headers.set("Accept", "application/json");
    return fetch(path, { ...init, headers, cache: "no-store" });
  };

  async function sendWithRefresh() {
    let token = initial.session!.access_token;
    let response = await send(token);
    if (response.status === 401) {
      const { data: refreshed, error } = await supabase.auth.refreshSession();
      if (error || !refreshed.session?.access_token) {
        throw new ApiError("Your session expired. Sign in again to continue.", 401, "UNAUTHORIZED");
      }
      token = refreshed.session.access_token;
      response = await send(token);
    }
    return response;
  }

  const method = (init.method ?? "GET").toUpperCase();
  const attempts = method === "GET" || method === "HEAD" ? 3 : 1;
  let response: Response | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const next = await sendWithRefresh();
      if (attempts > 1 && next.status >= 500 && attempt < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
      response = next;
      break;
    } catch (error) {
      lastError = error;
      if (attempt < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
      if (error instanceof ApiError) throw error;
      throw new Error("The OSCode service could not be reached. Check your connection and try again.");
    }
  }

  if (!response) {
    if (lastError instanceof Error) throw lastError;
    throw new Error("The OSCode service could not be reached. Check your connection and try again.");
  }

  if (!response.ok) {
    const problem = await readProblem(response);
    if (response.status >= 500) {
      throw new ApiError(problemMessage(problem, "The OSCode service is temporarily unavailable. Try again shortly."), response.status, problem.code, problem.errors);
    }
    throw new ApiError(
      problemMessage(problem, "The request could not be completed."),
      response.status,
      problem.code,
      problem.errors,
    );
  }
  if (response.status === 204) return undefined as T;
  const body = await response.text();
  return body.trim() ? JSON.parse(body) as T : undefined as T;
}
