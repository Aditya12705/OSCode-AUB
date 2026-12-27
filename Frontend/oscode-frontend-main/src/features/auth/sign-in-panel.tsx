"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InteractiveBackground } from "@/components/interactive-background";
import { siteData } from "@/content/site-data";
import { safeInternalPath } from "@/lib/safe-redirect";
import { useAuth } from "./auth-provider";

export function SignInPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, signInWithGoogle, authError } = useAuth();
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const nextPath = safeInternalPath(searchParams.get("next"), "/");
  const callbackError = searchParams.has("auth_error")
    ? "Google sign-in could not be completed. Please try again."
    : null;

  useEffect(() => {
    if (status === "authenticated") router.replace(nextPath);
  }, [status, router, nextPath]);

  async function startGoogleSignIn() {
    setWorking(true);
    setMessage(null);
    try {
      await signInWithGoogle(nextPath);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Google sign-in could not be started.",
      );
      setWorking(false);
    }
  }

  return (
    <main
      id="main"
      className="mobile-light on-dark grain drafting-grid relative isolate flex min-h-dvh items-center overflow-x-clip bg-void px-4 pt-24 pb-16 text-paper sm:px-10"
    >
      <InteractiveBackground />
      <section className="relative z-10 mx-auto w-full max-w-xl rounded-[var(--radius-card)] border border-hairline-dark bg-surface p-6 sm:p-10">
        <h1 className="font-display text-display font-semibold text-paper">
          Sign in to OSCode.
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-muted-dark">
          Continue with your Google account to register for events, check in with
          QR, and manage your {siteData.brand.chapter} profile.
        </p>

        {status === "unconfigured" && (
          <p
            role="alert"
            className="mt-6 rounded-[var(--radius-card)] border border-hairline-dark bg-void p-4 text-sm text-muted-dark"
          >
            Sign-in isn’t available right now. Please check back soon.
          </p>
        )}
        {(message || callbackError || authError) && (
          <p
            role="alert"
            className="mt-6 rounded-[var(--radius-card)] border border-hazard/40 bg-hazard/10 p-4 text-sm text-hazard"
          >
            {message ?? callbackError ?? authError}
          </p>
        )}

        <div className="mt-8">
          <button
            type="button"
            disabled={working || status === "unconfigured"}
            onClick={startGoogleSignIn}
            className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-[var(--color-text)] px-6 text-base font-semibold text-[var(--color-background)] transition-colors hover:bg-[var(--color-background)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span
              aria-hidden
              className="grid size-6 place-items-center rounded-full bg-void font-mono text-xs font-bold text-paper"
            >
              G
            </span>
            <span>{working ? "Opening Google…" : "Continue with Google"}</span>
            <ArrowUpRight size={18} aria-hidden />
          </button>
          <p className="mt-4 text-xs leading-relaxed text-muted-dark">
            After signing in, your profile collects your name, enrollment
            number, branch, year, and optional photo for membership and event
            check-in. Enrollment numbers are never public.
          </p>
        </div>

        <div className="mt-8 border-t border-hairline-dark pt-6">
          <Button href="/" variant="ghost-dark" arrow={false}>
            Back to OSCode
          </Button>
        </div>
      </section>
    </main>
  );
}
