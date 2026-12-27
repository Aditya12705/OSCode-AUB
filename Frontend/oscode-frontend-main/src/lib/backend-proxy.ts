import type { NextRequest } from "next/server";

function backendBaseUrl() {
  return (process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL)?.trim().replace(/\/+$/, "") || null;
}

export async function proxyBackendRequest(request: NextRequest, backendPath: string) {
  const baseUrl = backendBaseUrl();
  if (!baseUrl) {
    return Response.json(
      {
        type: "about:blank",
        title: "Service configuration error",
        status: 500,
        detail: "Set API_BASE_URL in the frontend server environment.",
        code: "API_BASE_URL_MISSING",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  const target = new URL(`${backendPath}${request.nextUrl.search}`, baseUrl);
  const headers = new Headers();
  for (const name of ["accept", "authorization", "content-type"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
    });
    const isPublicEventsRequest =
      upstream.status === 200 && !headers.has("authorization") &&
      request.method === "GET" &&
      (backendPath === "/api/events" || /^\/api\/events\/[^/]+$/.test(backendPath));
    const responseHeaders = new Headers({
      "Cache-Control": isPublicEventsRequest
        ? "public, max-age=0, s-maxage=15, stale-while-revalidate=30"
        : "no-store",
    });
    for (const name of ["content-type", "retry-after", "www-authenticate"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json(
      {
        type: "about:blank",
        title: "Bad Gateway",
        status: 502,
        detail: "The backend service could not be reached.",
        code: "UPSTREAM_UNAVAILABLE",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
