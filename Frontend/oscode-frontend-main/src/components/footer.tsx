"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { siteData } from "@/content/site-data";
import { useAuth } from "@/features/auth/auth-provider";
import { isDemoMode } from "@/lib/demo-events";

const PAGE_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "Team", href: "/team" },
  { label: "Projects", href: "/projects" },
  { label: "Gallery", href: "/gallery" },
  { label: "Play", href: "/play" },
  { label: "Join", href: "/join" },
  { label: "Sign in", href: "/signin" },
  { label: "Privacy", href: "/privacy" },
];

export function Footer() {
  const { status } = useAuth();
  const signedIn = status === "authenticated" || isDemoMode();
  const links = signedIn
    ? PAGE_LINKS.filter((link) => link.href !== "/signin")
    : PAGE_LINKS;
  return (
    <footer className="relative z-20 border-t border-[var(--color-border)] bg-[var(--color-background)] py-7 text-[var(--color-text)] sm:py-12">
      <div className="mx-auto max-w-[84rem] px-4 sm:px-10">
        <div className="grid gap-5 lg:grid-cols-12 lg:gap-8 lg:items-start">
          <div className="lg:col-span-5">
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/" aria-label="OSCode home" className="inline-flex min-h-9 items-center">
                <Image
                  src={siteData.brand.oscodeLogo.src}
                  alt={siteData.brand.oscodeLogo.alt}
                  width={siteData.brand.oscodeLogo.width}
                  height={siteData.brand.oscodeLogo.height}
                  className="h-9 w-auto object-contain sm:h-12"
                />
              </Link>
              <Link href="/" aria-label="Amity University Bengaluru" className="inline-flex min-h-9 items-center">
                <Image
                  src={siteData.brand.amityLogo.src}
                  alt={siteData.brand.amityLogo.alt}
                  width={siteData.brand.amityLogo.width}
                  height={siteData.brand.amityLogo.height}
                  className="h-6 w-auto object-contain sm:h-7"
                />
              </Link>
            </div>
            <p className="mt-3 max-w-[22rem] text-xs leading-relaxed text-[var(--color-muted)] sm:text-sm">
              Student-led technology chapter at {siteData.brand.chapter}.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-7 lg:gap-6">
            <nav aria-label="Pages">
              <h2 className="text-[0.62rem] font-medium tracking-[0.28em] text-[var(--color-muted)] uppercase">
                Pages
              </h2>
              <ul className="mt-2 grid gap-0">
                {links.slice(0, 7).map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-8 items-center text-xs text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)] sm:min-h-10 sm:text-sm"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Participate">
              <h2 className="text-[0.62rem] font-medium tracking-[0.28em] text-[var(--color-muted)] uppercase">
                Participate
              </h2>
              <ul className="mt-2 grid gap-0">
                {links.slice(7).map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-8 items-center text-xs text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)] sm:min-h-10 sm:text-sm"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="OSCode" className="hidden sm:block">
              <h2 className="text-[0.62rem] font-medium tracking-[0.28em] text-[var(--color-muted)] uppercase">
                OSCode
              </h2>
              <ul className="mt-3 grid gap-0.5">
                <li>
                  <a
                    href={siteData.brand.officialSiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)]"
                  >
                    {siteData.brand.officialSiteLabel}
                    <ArrowUpRight size={14} aria-hidden />
                  </a>
                </li>
                {siteData.socials.map((social) => (
                  <li key={social.href}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 text-sm text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)]"
                    >
                      {social.label}
                      <ArrowUpRight size={14} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-8 border-t border-[var(--color-border)] pt-5 text-xs text-[var(--color-muted)]">
          {siteData.brand.fullTitle}
        </div>
      </div>
    </footer>
  );
}
