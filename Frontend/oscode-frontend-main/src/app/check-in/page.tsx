"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/features/auth/auth-provider";
import { isProfileComplete } from "@/lib/profile-completeness";
import { apiRequest } from "@/lib/api/client";

function CheckIn() {
  const params = useSearchParams();
  const { status, profile, profileReady, authError, profileError } = useAuth();
  const [result, setResult] = useState<{ title: string; alreadyMarked: boolean } | null>(null);
  const [error, setError] = useState("");
  const invalid = params.has("expired") || params.has("offline");
  const ready = status === "authenticated" && profileReady && isProfileComplete(profile);
  useEffect(() => {
    if (!ready || invalid) return;
    let active = true;
    void apiRequest<{ title: string; alreadyMarked: boolean }>("/api/attendance/redeem", { method: "POST" })
      .then(data => { if (active) setResult(data); })
      .catch(err => { if (active) setError(err.message || "Please scan again."); });
    return () => { active = false; };
  }, [ready, invalid]);
  const failure = error || authError || profileError;
  const button = "inline-block rounded-full bg-cyan-300 px-6 py-3 font-semibold text-black";
  return <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-6 px-6 py-28">
    <p className="font-mono text-sm uppercase tracking-widest text-[var(--color-accent)]">OSCode · Event check-in</p>
    <div role="status" className="grid justify-items-start gap-5 text-lg">
      {invalid ? <h1>{params.has("expired") ? "That QR has expired." : "Couldn’t reach the attendance service."} Scan the latest QR on the screen.</h1>
      : result ? <><h1 className="text-4xl font-semibold text-emerald-500">{result.alreadyMarked ? "Already checked in" : "Attendance recorded"}</h1>
        <p>{result.title}</p><p>{profile?.fullName} · {profile?.enrollmentNumber}</p><Link href="/profile" className={button}>View profile</Link></>
      : failure || status === "unconfigured" ? <><p>{failure || "Sign-in unavailable."}</p><button className={button} onClick={() => location.reload()}>Try again</button></>
      : status === "signed-out" ? <><h1 className="text-4xl font-semibold">Finish your check-in</h1>
        <p>Sign in and complete your profile in this browser within 10 minutes of scanning. Your attendance will be recorded automatically.</p>
        <Link href="/signin?next=%2Fcheck-in" className={button}>Sign in to continue</Link></>
      : <p>{ready ? "Recording attendance…" : "Checking your profile…"}</p>}
    </div>
  </main>;
}

export default function Page() {
  return <Suspense fallback={<p>Opening check-in…</p>}><CheckIn /></Suspense>;
}
