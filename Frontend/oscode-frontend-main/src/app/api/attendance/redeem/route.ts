import type { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const token = req.cookies.get("oscode-pass")?.value;
  if (!token) return Response.json({ detail: "Scan the latest projected QR with this browser." }, { status: 410 });
  const result = await fetch(process.env.API_BASE_URL + "/api/attendance/redeem", {
    method: "POST", cache: "no-store",
    headers: { "Content-Type": "application/json", Authorization: req.headers.get("authorization") ?? "" },
    body: JSON.stringify({ token }),
  });
  return new Response(result.body, { status: result.status,
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
}
