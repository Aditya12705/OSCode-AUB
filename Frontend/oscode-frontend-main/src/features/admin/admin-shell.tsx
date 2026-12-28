"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  FolderKanban,
  GalleryHorizontal,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import { siteData } from "@/content/site-data";
import { isDemoMode } from "@/lib/demo-events";
import { adminNavigation } from "./navigation";

const iconByKey = {
  dashboard: LayoutDashboard,
  quizzes: ClipboardCheck,
  profiles: Users,
  events: CalendarDays,
  registrations: ClipboardList,
  attendance: ClipboardCheck,
  team: UserRound,
  projects: FolderKanban,
  gallery: GalleryHorizontal,
  announcements: Megaphone,
  enquiries: Mail,
} as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const { applicationUser, signOut } = useAuth();
  const demoMode = isDemoMode();
  const accountEmail = demoMode
    ? "demo@oscode.local"
    : (applicationUser?.email ?? "admin@oscode.local");
  const pageTitle =
    adminNavigation.find((item) => item.href === pathname)?.label ??
    "Admin workspace";

  async function logout() {
    if (demoMode) return;
    setLogoutError(null);
    try {
      await signOut();
      router.push("/");
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Sign out could not be completed.",
      );
    }
  }

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col bg-[var(--color-surface)] text-[var(--color-text)]">
      <div className="border-b border-[var(--color-border)] px-5 py-5">
        <Link
          href="/admin"
          onClick={() => setMobileNavOpen(false)}
          className="flex items-center gap-3"
        >
          <Image
            src={siteData.brand.oscodeLogo.src}
            alt={siteData.brand.oscodeLogo.alt}
            width={siteData.brand.oscodeLogo.width}
            height={siteData.brand.oscodeLogo.height}
            className="h-11 w-auto object-contain"
          />
          <span className="min-w-0">
            <span className="block font-[family-name:var(--font-serif)] text-xl leading-none font-light">
              Admin
            </span>
            <span className="mt-1 block text-[0.58rem] tracking-[0.2em] text-[var(--color-muted)] uppercase">
              OSCode workspace
            </span>
          </span>
        </Link>
        {demoMode && (
          <p className="mt-4 border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 px-2.5 py-1.5 font-mono text-[0.58rem] leading-relaxed tracking-[0.1em] text-[var(--color-accent)] uppercase">
            Demo preview · mock data only
          </p>
        )}
      </div>

      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-0.5 overflow-y-auto px-2 py-4"
      >
        {adminNavigation.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon =
            iconByKey[item.key as keyof typeof iconByKey] ?? ShieldCheck;
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-[2px] border-l-2 px-3 py-2.5 text-[0.72rem] font-medium tracking-[0.08em] transition-colors ${
                active
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
                  : "border-transparent text-[var(--color-muted)] hover:bg-[var(--color-text)]/5 hover:text-[var(--color-text)]"
              }`}
            >
              <Icon size={16} aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-[var(--color-border)] p-2">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-[0.72rem] text-[var(--color-muted)] transition-colors hover:bg-[var(--color-text)]/5 hover:text-[var(--color-text)]"
        >
          <ArrowLeft size={15} aria-hidden /> View public website
          <ExternalLink size={12} className="ml-auto" aria-hidden />
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          disabled={demoMode}
          title={demoMode ? "Sign out is disabled in demo mode" : undefined}
          className="flex w-full items-center gap-3 rounded-[2px] px-3 py-2.5 text-left text-[0.72rem] text-[var(--color-muted)] transition-colors hover:bg-[var(--color-text)]/5 hover:text-[var(--color-text)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <LogOut size={15} aria-hidden /> Sign out
        </button>
        {logoutError && (
          <p role="alert" className="px-3 pt-2 text-xs text-[var(--color-danger)]">
            {logoutError}
          </p>
        )}
        <div className="mt-2 truncate border-t border-[var(--color-border)] px-3 pt-3 text-[0.65rem] text-[var(--color-muted)]">
          {accountEmail}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh bg-[var(--color-background)] text-[var(--color-text)] lg:pl-[18rem]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[18rem] lg:block">
        {sidebar}
      </aside>

      <header className="sticky top-0 z-30 flex h-[4.25rem] items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-background)] px-4 sm:px-7">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            aria-label={
              mobileNavOpen ? "Close admin navigation" : "Open admin navigation"
            }
            aria-expanded={mobileNavOpen}
            aria-controls="admin-mobile-nav"
            className="grid size-10 place-items-center rounded-[2px] border border-[var(--color-border)] text-[var(--color-text)] lg:hidden"
          >
            {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div>
            <p className="text-[0.58rem] tracking-[0.22em] text-[var(--color-muted)] uppercase">
              OSCode administration
            </p>
            <h1 className="font-[family-name:var(--font-serif)] text-xl leading-tight font-light">
              {pageTitle}
            </h1>
          </div>
        </div>

        <div className="relative flex items-center gap-3">
          {demoMode && (
            <span className="hidden items-center gap-1.5 rounded-[2px] border border-[var(--color-accent)]/30 px-2.5 py-1 font-mono text-[0.58rem] tracking-[0.1em] text-[var(--color-accent)] uppercase sm:inline-flex">
              <ShieldCheck size={12} aria-hidden /> Demo mode
            </span>
          )}
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={accountMenuOpen}
            onClick={() => setAccountMenuOpen((open) => !open)}
            className="flex items-center gap-2 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] py-1.5 pr-3 pl-1.5 text-left transition-colors hover:border-[var(--color-border)]"
          >
            <span className="grid size-7 place-items-center rounded-[2px] bg-[var(--color-accent)]/15 text-xs font-semibold text-[var(--color-accent)]">
              {accountEmail.slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden max-w-[11rem] truncate text-[0.68rem] text-[var(--color-text)] sm:block">
              {accountEmail}
            </span>
          </button>
          {accountMenuOpen && (
            <div
              role="menu"
              aria-label="Admin account menu"
              className="absolute top-full right-0 z-50 mt-2 w-60 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[0_18px_50px_color-mix(in_srgb, var(--color-background)_60%,transparent)]"
            >
              <p className="truncate px-3 py-2 text-xs text-[var(--color-muted)]">
                {accountEmail}
              </p>
              <Link
                role="menuitem"
                href="/profile"
                onClick={() => setAccountMenuOpen(false)}
                className="block rounded-[2px] px-3 py-2 text-sm text-[var(--color-text)] hover:bg-[var(--color-text)]/5"
              >
                My profile
              </Link>
              <Link
                role="menuitem"
                href="/"
                onClick={() => setAccountMenuOpen(false)}
                className="block rounded-[2px] px-3 py-2 text-sm text-[var(--color-text)] hover:bg-[var(--color-text)]/5"
              >
                View public website
              </Link>
              <button
                role="menuitem"
                type="button"
                disabled={demoMode}
                onClick={() => {
                  setAccountMenuOpen(false);
                  void logout();
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-[2px] px-3 py-2 text-left text-sm text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <LogOut size={14} aria-hidden /> Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      {mobileNavOpen && (
        <>
          <button
            type="button"
            aria-label="Close admin navigation overlay"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 z-30 bg-[var(--color-background)] lg:hidden"
          />
          <aside
            id="admin-mobile-nav"
            className="fixed inset-y-0 left-0 z-40 w-[min(20rem,86vw)] border-r border-[var(--color-border)] shadow-2xl lg:hidden"
          >
            {sidebar}
          </aside>
        </>
      )}

      {logoutError && (
        <p
          role="alert"
          className="mx-auto max-w-[90rem] px-4 pb-2 text-sm text-[var(--color-danger)] sm:px-7"
        >
          {logoutError}
        </p>
      )}

      <main className="mx-auto w-full max-w-[90rem] px-4 py-6 sm:px-7 sm:py-8">
        {children}
      </main>
    </div>
  );
}
