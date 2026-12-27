"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { Footer } from "@/components/footer";
import { InteractiveBackground } from "@/components/interactive-background";
import { PageHeader } from "@/components/ui/page-header";
import { siteData } from "@/content/site-data";
import { useAuth } from "@/features/auth/auth-provider";
import { MyQrPanel } from "@/features/profile/my-qr-panel";
import { isProfileComplete } from "@/lib/profile-completeness";

export default function JoinPage() {
  const { status, profile, signInWithGoogle, authError } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle("/join");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Google sign-in could not be started.",
      );
      setBusy(false);
    }
  }

  const authenticated = status === "authenticated";
  const checking = status === "loading";
  const unconfigured = status === "unconfigured";
  const complete = authenticated && isProfileComplete(profile);

  return (
    <>
      <main id="main" className="mobile-light relative isolate overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]">
        <InteractiveBackground />
        <PageHeader>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <p className="text-[0.68rem] tracking-[0.34em] text-[var(--color-muted)] uppercase">
                Join OSCode
              </p>
              <h1
                className="mt-5 max-w-[14ch] text-[clamp(2.4rem,1.6rem+4vw,5rem)] leading-[0.98] font-light text-[var(--color-text)] [text-wrap:balance]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {siteData.join.headline}
              </h1>
              <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-[var(--color-muted)] sm:text-lg">
                {siteData.join.body}
              </p>

              {!authenticated ? (
                <div className="mt-8 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7">
                  <p className="font-mono text-[0.62rem] tracking-[0.14em] text-[var(--color-accent)] uppercase">
                    Step 1 of 3 · Sign in
                  </p>
                  <h2
                    className="mt-3 text-2xl leading-tight font-light text-[var(--color-text)]"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    Sign in with Google first.
                  </h2>
                  <p className="mt-2 max-w-[28rem] text-sm leading-relaxed text-[var(--color-muted)]">
                    {checking
                      ? "Checking your sign-in…"
                      : unconfigured
                        ? "Sign-in is not configured yet. Once Google sign-in is enabled, you can continue here."
                        : "After sign-in we will ask only for the profile details you have not added yet, then bring you back here."}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleGoogleSignIn()}
                      disabled={busy || checking || unconfigured}
                      className="inline-flex min-h-12 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-6 text-[0.68rem] font-semibold tracking-[0.22em] text-[var(--color-background)] uppercase transition-colors hover:bg-[var(--color-text)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy
                        ? "Opening Google…"
                        : checking
                          ? "Checking…"
                          : "Continue with Google"}
                      <ArrowUpRight size={15} aria-hidden />
                    </button>
                    <Link
                      href="/signin"
                      className="inline-flex min-h-12 items-center rounded-[2px] border border-[var(--color-border)] px-6 text-[0.68rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-border)]"
                    >
                      Sign in page
                    </Link>
                  </div>

                  {(error || authError) && (
                    <p role="alert" className="mt-4 text-sm text-[var(--color-danger)]">
                      {error || authError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-8 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7">
                  <p className="font-mono text-[0.62rem] tracking-[0.14em] text-[var(--color-accent)] uppercase">
                    {complete ? "Step 3 of 3 · You're set" : "Step 2 of 3 · Profile"}
                  </p>
                  <h2
                    className="mt-3 text-2xl leading-tight font-light text-[var(--color-text)]"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {complete
                      ? "Your OSCode profile is complete."
                      : "Finish your profile."}
                  </h2>
                  {complete && profile ? (
                    <dl className="mt-5 grid gap-2 text-sm text-[var(--color-muted)]">
                      <div className="flex justify-between gap-4 border-b border-[var(--color-border)] pb-2">
                        <dt>Name</dt>
                        <dd className="text-[var(--color-text)]">{profile.fullName}</dd>
                      </div>
                      <div className="flex justify-between gap-4 border-b border-[var(--color-border)] pb-2">
                        <dt>Enrollment number</dt>
                        <dd className="text-[var(--color-text)]">
                          {profile.enrollmentNumber}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4 border-b border-[var(--color-border)] pb-2">
                        <dt>Branch</dt>
                        <dd className="text-right text-[var(--color-text)]">
                          {[profile.course?.name, profile.department?.name]
                            .filter(Boolean)
                            .join(" · ")}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt>Year</dt>
                        <dd className="text-[var(--color-text)]">
                          {profile.academicYear?.name}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-2 max-w-[28rem] text-sm leading-relaxed text-[var(--color-muted)]">
                      Complete the missing details to finish signing up. You
                      will then return to this page.
                    </p>
                  )}

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <Link
                      href={complete ? "/profile" : "/onboarding?next=%2Fjoin"}
                      className="inline-flex min-h-12 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-6 text-[0.68rem] font-semibold tracking-[0.22em] text-[var(--color-background)] uppercase transition-colors hover:bg-[var(--color-text)]"
                    >
                      {complete ? "Open profile" : "Finish profile"}
                      <ArrowUpRight size={15} aria-hidden />
                    </Link>
                    <Link
                      href="/events"
                      className="inline-flex min-h-12 items-center rounded-[2px] border border-[var(--color-border)] px-6 text-[0.68rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-border)]"
                    >
                      Browse events
                    </Link>
                  </div>
                </div>
              )}

              <p className="mt-5 max-w-[34rem] text-xs leading-relaxed text-[var(--color-muted)]">
                DRAFT: Sign-up collects your name, enrollment number, branch,
                year, and optional photo to verify student membership and event
                attendance. Enrollment numbers are never public.
              </p>
            </div>

            <div className="lg:col-span-6">
              {authenticated ? (
                <>
                  <MyQrPanel enabled={authenticated} />
                  <p className="mt-4 max-w-[26rem] text-xs leading-relaxed text-[var(--color-muted)]">
                    After completing your profile you get a personal attendance
                    QR. An admin scans it at the event you attend.
                  </p>
                </>
              ) : (
                <div className="rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7">
                  <span className="grid size-11 place-items-center rounded-full border border-[var(--color-border)] text-[var(--color-accent)]">
                    <LockKeyhole size={18} aria-hidden />
                  </span>
                  <p className="mt-4 font-mono text-[0.62rem] tracking-[0.14em] text-[var(--color-accent)] uppercase">
                    How it works
                  </p>
                  <ol className="mt-4 grid gap-4">
                    <li className="flex gap-3">
                      <span className="font-mono text-[0.65rem] text-[var(--color-accent)]">
                        01
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[var(--color-text)]">
                          Sign in with Google
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                          Use your Google account so the chapter can verify your
                          OSCode membership.
                        </p>
                      </div>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-mono text-[0.65rem] text-[var(--color-accent)]">
                        02
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[var(--color-text)]">
                          Complete your profile
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                          Add your name, enrollment number, branch and year. You
                          are only asked for what is missing.
                        </p>
                      </div>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-mono text-[0.65rem] text-[var(--color-accent)]">
                        03
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[var(--color-text)]">
                          Get your QR
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                          Show your personal attendance QR at events for quick
                          check-in.
                        </p>
                      </div>
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        </PageHeader>
      </main>
      <Footer />
    </>
  );
}
