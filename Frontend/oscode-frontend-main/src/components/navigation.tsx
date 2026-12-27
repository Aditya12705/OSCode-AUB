"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { siteData } from "@/content/site-data";
import { useAuth } from "@/features/auth/auth-provider";
import { hasAdminRole } from "@/features/auth/roles";
import { isDemoMode } from "@/lib/demo-events";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "Team", href: "/team" },
  { label: "Projects", href: "/projects" },
  { label: "Gallery", href: "/gallery" },
  { label: "Play", href: "/play" },
];

/** Shared top navigation for the public site, including the landing page. */
export function Navigation() {
  const pathname = usePathname();
  const { status, applicationUser, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutBusy, setSignOutBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const demoPreview = isDemoMode();
  const authPending = !mounted || status === "loading";
  const signedIn = mounted && (status === "authenticated" || demoPreview);
  const isAdmin =
    status === "authenticated" && hasAdminRole(applicationUser?.roles);

  useEffect(() => {
    if (!mobileOpen) return;
    const scrollY = window.scrollY;
    const previous = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    };
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    menuRef.current?.scrollTo({ top: 0 });
    const firstLink = menuRef.current?.querySelector<HTMLElement>("a, button");
    firstLink?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !menuRef.current) return;
      const focusables = Array.from(
        menuRef.current.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        ),
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.position = previous.position;
      document.body.style.top = previous.top;
      document.body.style.width = previous.width;
      document.body.style.overflow = previous.overflow;
      window.scrollTo(0, scrollY);
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  async function handleSignOut() {
    if (demoPreview && status !== "authenticated") {
      setMobileOpen(false);
      return;
    }
    setSignOutBusy(true);
    setError(null);
    try {
      await signOut();
      setMobileOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign out failed.");
    } finally {
      setSignOutBusy(false);
    }
  }

  if (pathname.startsWith("/admin")) return null;

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className="on-dark fixed inset-x-0 top-0 z-50 border-b border-[#17283d] bg-[#07111d]"
    >
      <div className="relative z-50 mx-auto flex h-[72px] w-full max-w-[90rem] items-center justify-between gap-4 px-4 text-[var(--color-text)] sm:px-8">
        <Link
          href="/"
          aria-label="OSCode Amity Bengaluru home"
          className="ml-2 flex min-h-11 shrink-0 items-center sm:ml-3"
        >
          <Image
            src={siteData.brand.oscodeLogo.src}
            alt={siteData.brand.oscodeLogo.alt}
            width={siteData.brand.oscodeLogo.width}
            height={siteData.brand.oscodeLogo.height}
            className="h-11 w-auto object-contain sm:h-12"
            priority
          />
        </Link>

        <div className="absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-4 whitespace-nowrap lg:flex">
          <nav
            aria-label="Main navigation"
            className="flex items-center gap-0.5"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex min-h-11 items-center px-2.5 text-[0.62rem] font-medium tracking-[0.16em] uppercase transition-colors xl:px-3 xl:text-[0.68rem] xl:tracking-[0.22em] ${
                    active
                      ? "text-[var(--color-accent)]"
                      : "text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  }`}
                >
                  {link.label}
                  {active && (
                    <span
                      aria-hidden
                      className="absolute bottom-2 left-1/2 h-px w-4 -translate-x-1/2 bg-[var(--color-accent)] shadow-[0_0_10px_color-mix(in_srgb, var(--color-accent)_80%,transparent)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <span aria-hidden className="h-5 w-px bg-[var(--color-accent-soft)]" />

          <div className="flex items-center gap-1">
            {authPending ? (
              <span
                aria-hidden
                className="inline-flex min-h-11 items-center gap-2 px-2.5 xl:px-3"
              >
                <span className="h-3 w-12 animate-pulse rounded-full bg-[var(--color-accent-soft)]" />
              </span>
            ) : signedIn ? (
              <>
                <Link
                  href="/profile"
                  className={`inline-flex min-h-11 items-center px-2.5 text-[0.6rem] font-medium tracking-[0.12em] uppercase transition-colors xl:px-3 xl:text-[0.68rem] xl:tracking-[0.22em] ${
                    pathname === "/profile"
                      ? "text-[var(--color-accent)]"
                      : "text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  }`}
                >
                  Profile
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="inline-flex min-h-11 items-center px-2.5 text-[0.6rem] font-medium tracking-[0.12em] text-[var(--color-text)] uppercase transition-colors hover:text-[var(--color-accent)] xl:px-3 xl:text-[0.68rem] xl:tracking-[0.22em]"
                  >
                    Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signOutBusy}
                  className="inline-flex min-h-11 items-center gap-1.5 px-2.5 text-[0.6rem] font-medium tracking-[0.12em] text-[var(--color-text)] uppercase transition-colors hover:text-[var(--color-accent)] disabled:opacity-50 xl:px-3 xl:text-[0.68rem] xl:tracking-[0.22em]"
                >
                  <LogOut size={14} aria-hidden />
                  {signOutBusy ? "Wait" : "Sign out"}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/signin"
                  className="inline-flex min-h-11 items-center px-2.5 text-[0.6rem] font-medium tracking-[0.12em] text-[var(--color-text)] uppercase transition-colors hover:text-[var(--color-accent)] xl:px-3 xl:text-[0.68rem] xl:tracking-[0.22em]"
                >
                  Sign in
                </Link>
                <Link
                  href="/join"
                  className="inline-flex min-h-11 items-center rounded-full border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.6rem] font-semibold tracking-[0.14em] text-[var(--color-background)] uppercase transition-colors hover:bg-[var(--color-text)] xl:px-6 xl:text-[0.68rem] xl:tracking-[0.22em]"
                >
                  Join
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            aria-label="Amity University Bengaluru"
            className="-mr-1 inline-flex min-h-11 shrink-0 items-center sm:-mr-2"
          >
            <Image
              src={siteData.brand.amityLogo.src}
              alt={siteData.brand.amityLogo.alt}
              width={siteData.brand.amityLogo.width}
              height={siteData.brand.amityLogo.height}
              className="h-6 w-auto object-contain sm:h-8"
              priority
            />
          </Link>

          <button
            ref={toggleRef}
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            onClick={() => setMobileOpen((open) => !open)}
            className="grid size-11 place-items-center rounded-full border border-[var(--color-border)] text-[var(--color-text)] lg:hidden"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mx-auto max-w-[90rem] px-4 pb-2 text-xs text-[var(--color-danger)]"
        >
          {error}
        </p>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-40 overflow-hidden bg-[var(--color-background)] lg:hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_8%,color-mix(in_srgb, var(--color-accent)_18%,transparent),transparent_42%),radial-gradient(circle_at_92%_92%,color-mix(in_srgb, var(--color-accent)_10%,transparent),transparent_48%)]"
          />
          <Image
            src={siteData.brand.oscodeLogo.src}
            alt=""
            aria-hidden
            width={siteData.brand.oscodeLogo.width}
            height={siteData.brand.oscodeLogo.height}
            className="pointer-events-none absolute -right-20 top-1/2 h-[30rem] w-auto -translate-y-1/2 opacity-[0.07]"
          />
          <nav
            ref={menuRef}
            id="mobile-nav"
            aria-label="Mobile navigation"
            data-lenis-prevent
            className="relative flex h-[100dvh] flex-col touch-pan-y overflow-y-auto overscroll-contain px-6 pt-24 pb-10"
          >
            <div className="mb-5">
              <p className="text-[0.65rem] tracking-[0.32em] text-[var(--color-accent)] uppercase">
                Menu
              </p>
              <p className="mt-2 max-w-[15rem] text-sm leading-relaxed text-[var(--color-muted)]">
                OSCode · Amity University Bengaluru
              </p>
            </div>
            <ul className="grid gap-1">
              {NAV_LINKS.map((link, index) => {
                const active = isActive(link.href);
                return (
                  <li
                    key={link.href}
                    style={{ animationDelay: `${index * 45}ms` }}
                    className="animate-[os-link-in_0.4s_cubic-bezier(0.22,1,0.36,1)_both]"
                  >
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-14 items-center gap-3 font-[family-name:var(--font-serif)] text-3xl font-light ${
                        active ? "text-[var(--color-accent)]" : "text-[var(--color-text)]"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="size-2 rounded-full bg-[var(--color-accent)]"
                        />
                      )}
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-auto grid gap-2 border-t border-[var(--color-border)] pt-6">
              <p
                className="mb-3 max-w-[17rem] text-2xl leading-[1.05] font-light text-[var(--color-text)]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Your first commit starts here.
              </p>
              {authPending ? (
                <span
                  aria-hidden
                  className="h-12 animate-pulse rounded-[2px] border border-[var(--color-border)] bg-[var(--color-accent-soft)]"
                />
              ) : signedIn ? (
                <>
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-12 items-center justify-center rounded-[2px] border border-[var(--color-border)] text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase"
                  >
                    Profile
                  </Link>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-12 items-center justify-center rounded-[2px] border border-[var(--color-border)] text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase"
                    >
                      Admin
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={signOutBusy}
                    className="flex min-h-12 items-center justify-center gap-2 rounded-[2px] border border-[var(--color-border)] text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase disabled:opacity-50"
                  >
                    <LogOut size={15} aria-hidden /> Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/signin"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-12 items-center justify-center rounded-[2px] border border-[var(--color-border)] text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/join"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-12 items-center justify-center rounded-[2px] bg-[var(--color-text)] text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--color-background)] uppercase"
                  >
                    Join space
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
