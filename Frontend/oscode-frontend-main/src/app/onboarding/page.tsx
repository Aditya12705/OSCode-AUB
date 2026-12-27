"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Footer } from "@/components/footer";
import { InteractiveBackground } from "@/components/interactive-background";
import { PageHeader } from "@/components/ui/page-header";
import { useAuth } from "@/features/auth/auth-provider";
import { EventProfileCompletionForm } from "@/features/events/event-profile-completion-form";
import { isProfileComplete } from "@/lib/profile-completeness";
import { safeInternalPath } from "@/lib/safe-redirect";

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeInternalPath(searchParams.get("next"), "/");
  const { status, profileReady, profile } = useAuth();

  useEffect(() => {
    if (status === "signed-out") {
      const onboardingPath = `/onboarding?next=${encodeURIComponent(next)}`;
      router.replace(`/signin?next=${encodeURIComponent(onboardingPath)}`);
    }
  }, [next, router, status]);

  useEffect(() => {
    if (
      status === "authenticated" &&
      profileReady &&
      isProfileComplete(profile)
    ) {
      router.replace(next);
    }
  }, [next, profile, profileReady, router, status]);

  if (status === "loading" || status === "signed-out") {
    return (
      <main className="mobile-light grid min-h-svh place-items-center bg-[var(--color-background)] px-5 text-[var(--color-text)]">
        <p role="status" className="text-sm text-[var(--color-muted)]">
          Preparing your profile…
        </p>
      </main>
    );
  }

  if (status === "authenticated" && profileReady && isProfileComplete(profile)) {
    return (
      <main className="mobile-light grid min-h-svh place-items-center bg-[var(--color-background)] px-5 text-[var(--color-text)]">
        <p role="status" className="text-sm text-[var(--color-muted)]">
          Profile complete. Returning you…
        </p>
      </main>
    );
  }

  return (
    <>
      <main id="main" className="mobile-light relative isolate overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]">
        <InteractiveBackground />
        <PageHeader>
          <div className="mx-auto max-w-2xl">
            <p className="text-[0.68rem] tracking-[0.34em] text-[var(--color-muted)] uppercase">
              One profile per person
            </p>
            <h1
              className="mt-5 text-[clamp(2.4rem,1.6rem+4vw,5rem)] leading-[0.98] font-light text-[var(--color-text)] [text-wrap:balance]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Finish your profile.
            </h1>
            <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-[var(--color-muted)]">
              We only ask for the details missing from your OSCode profile. Once
              saved, we will take you back to where you were.
            </p>
            <EventProfileCompletionForm
              purpose="continue"
              onComplete={() => router.replace(next)}
            />
          </div>
        </PageHeader>
      </main>
      <Footer />
    </>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="mobile-light grid min-h-svh place-items-center bg-[var(--color-background)] text-sm text-[var(--color-muted)]">
          Loading…
        </main>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
