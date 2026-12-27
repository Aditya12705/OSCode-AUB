import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { safeInternalPath } from "@/lib/safe-redirect";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextPath = safeInternalPath(url.searchParams.get("next"), "/");

  if (!code) return NextResponse.redirect(new URL("/signin?auth_error=callback", url.origin));
  if (!getSupabasePublicConfig()) return NextResponse.redirect(new URL("/signin?setup=required", url.origin));

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/signin?auth_error=callback", url.origin));

  return NextResponse.redirect(new URL(nextPath, url.origin));
}
