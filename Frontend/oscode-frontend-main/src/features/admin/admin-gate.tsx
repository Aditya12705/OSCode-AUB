"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import { hasAdminRole } from "@/features/auth/roles";
import { isDemoMode } from "@/lib/demo-events";

const AdminShell = dynamic(
  () => import("./admin-shell").then((module) => module.AdminShell),
  {
    ssr: false,
    loading: () => <div role="status" className="grid min-h-svh place-items-center bg-[var(--color-raised)] text-sm text-ink/55">Loading admin workspace…</div>,
  },
);

type RoleCheck = "checking" | "allowed" | "denied" | "error";

function GateCard({ title, children, icon = "shield" }: { title: string; children: ReactNode; icon?: "shield" | "alert" }) {
  const Icon = icon === "shield" ? ShieldCheck : ShieldAlert;
  return (
    <main className="grid min-h-svh place-items-center bg-[var(--color-background)] px-5 text-[var(--color-text)]">
      <section className="w-full max-w-md rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[0_22px_70px_-48px_color-mix(in_srgb, var(--color-background)_80%,transparent)]">
        <span className="grid size-11 place-items-center rounded-[2px] border border-[var(--color-accent)]/25 text-[var(--color-accent)]">
          <Icon size={20} aria-hidden />
        </span>
        <h1
          className="mt-5 text-2xl leading-none font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {title}
        </h1>
        <div className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
          {children}
        </div>
      </section>
    </main>
  );
}

export function AdminGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, session, accountLoading, refreshApplicationUser } = useAuth();
  const [check, setCheck] = useState<RoleCheck>("checking");
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const userId = session?.user.id ?? null;

  const verify = useCallback(async () => {
    const expectedUserId = userId;
    if (!expectedUserId) return;
    try {
      const appUser = await refreshApplicationUser();
      if (appUser.id !== expectedUserId) {
        setCheck("denied");
        setVerifiedUserId(expectedUserId);
        return;
      }
      setVerifiedUserId(expectedUserId);
      setCheck(hasAdminRole(appUser.roles) ? "allowed" : "denied");
      setCheckError(null);
    } catch (error) {
      setVerifiedUserId(expectedUserId);
      setCheck("error");
      setCheckError(error instanceof Error ? error.message : "The backend could not verify administrator access.");
    }
  }, [refreshApplicationUser, userId]);

  useEffect(() => {
    if (status !== "authenticated" || accountLoading || !userId) return;
    let active = true;
    void refreshApplicationUser().then((appUser) => {
      if (!active) return;
      setVerifiedUserId(userId);
      setCheck(appUser.id === userId && hasAdminRole(appUser.roles) ? "allowed" : "denied");
      setCheckError(null);
    }).catch((error: unknown) => {
      if (!active) return;
      setVerifiedUserId(userId);
      setCheck("error");
      setCheckError(error instanceof Error ? error.message : "The backend could not verify administrator access.");
    });
    return () => { active = false; };
  }, [status, accountLoading, userId, refreshApplicationUser]);

  useEffect(() => {
    if (status === "signed-out" && !isDemoMode()) {
      router.replace("/signin");
    }
  }, [status, router]);

  useEffect(() => {
    function onAccessLost() {
      setCheck("denied");
      setVerifiedUserId(userId);
      router.replace("/");
    }
    function onVisible() {
      if (document.visibilityState !== "visible" || status !== "authenticated" || !userId) return;
      setCheck("checking");
      void verify();
    }
    window.addEventListener("oscode-admin-access-lost", onAccessLost);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("oscode-admin-access-lost", onAccessLost);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, status, userId, verify]);

  if (isDemoMode()) return <AdminShell>{children}</AdminShell>;

  if (status === "unconfigured") return <GateCard title="Admin access unavailable">Configure Supabase before opening the admin workspace.</GateCard>;
  if (status === "signed-out") return <GateCard title="Sign in required">Redirecting you to sign in.</GateCard>;
  if (status !== "authenticated" || accountLoading || check === "checking" || verifiedUserId !== userId) {
    return <GateCard title="Verifying access">Checking your current OSCode administrator role with the backend.</GateCard>;
  }
  if (check === "denied") return <GateCard title="Admin access denied" icon="alert">This account does not currently have the backend-authorized admin role. <Link href="/" className="font-semibold text-violet-deep underline">Return to OSCode</Link>.</GateCard>;
  if (check === "error") {
    return <GateCard title="Could not verify admin access" icon="alert">{checkError ?? "The backend could not verify administrator access."}<button type="button" onClick={() => { setCheck("checking"); void verify(); }} className="mt-4 block rounded-full bg-ink px-4 py-2 text-sm font-semibold text-[var(--color-text)]">Try again</button></GateCard>;
  }

  return <AdminShell>{children}</AdminShell>;
}
