import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const redirect = (suffix = "") => {
    const response = NextResponse.redirect(new URL("/check-in" + suffix, req.url), 303);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  };
  if (!/^[\w-]{22}$/.test(code)) return redirect("?expired=1");
  try {
    const result = await fetch(process.env.API_BASE_URL + "/api/attendance/claim", {
      method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: code }),
    });
    if (!result.ok) return redirect(result.status === 410 ? "?expired=1" : "?offline=1");
    const { token } = await result.json();
    const response = redirect();
    response.cookies.set("oscode-pass", token, {
      path: "/api/attendance/redeem", maxAge: 600, sameSite: "lax", httpOnly: true,
      secure: req.nextUrl.protocol === "https:",
    });
    return response;
  } catch { return redirect("?offline=1"); }
}
