"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-provider";
import { isProfileComplete } from "@/lib/profile-completeness";

const SKIP_PREFIXES = ["/admin", "/onboarding", "/signin", "/auth", "/events", "/play"];

/** Sends signed-in users with incomplete profiles through first-sign-in onboarding. */
export function ProfileOnboardingGate() {
  const router = useRouter();
  const { status, profileReady, profile } = useAuth();

  useEffect(() => {
    if (status !== "authenticated" || !profileReady) return;
    const path = window.location.pathname;
    if (SKIP_PREFIXES.some((prefix) => path.startsWith(prefix))) return;
    if (isProfileComplete(profile)) return;
    const next = `${path}${window.location.search}`;
    router.replace(`/onboarding?next=${encodeURIComponent(next)}`);
  }, [profile, profileReady, router, status]);

  return null;
}
