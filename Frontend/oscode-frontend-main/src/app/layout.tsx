import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AuthProvider } from "@/features/auth/auth-provider";
import { Navigation } from "@/components/navigation";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ProfileOnboardingGate } from "@/components/profile-onboarding-gate";
import { siteData } from "@/content/site-data";
import { clashDisplay, cormorantGaramond, generalSans, jetbrainsMono } from "./fonts";
import "./globals.css";
import "./landing.css";

function resolveMetadataBase() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!raw) return new URL("http://localhost:3000");
  const normalized = raw.startsWith("http") ? raw : `https://${raw}`;
  try {
    return new URL(normalized);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  alternates: { canonical: "./" },
  title: {
    default: `${siteData.brand.name} — ${siteData.brand.chapter}`,
    template: `%s · ${siteData.brand.name} Amity Bengaluru`,
  },
  description: siteData.hero.subcopy,
  openGraph: {
    type: "website",
    siteName: siteData.brand.fullTitle,
    title: `${siteData.brand.name} — ${siteData.brand.chapter}`,
    description: siteData.hero.subcopy,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteData.brand.name} — ${siteData.brand.chapter}`,
    description: siteData.hero.subcopy,
  },
};

export const viewport: Viewport = {
  themeColor: "var(--color-background)",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${clashDisplay.variable} ${cormorantGaramond.variable} ${generalSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://db.onlinewebfonts.com/c/8cb707a9b8a73f8a7403336b861c3074?family=BubbledotICG-FinePos"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
          integrity="sha512-SnH5WK+bZxgPHs44uWIX+LLJAJ9/2PkPKZ5QiAj6Ta86w+fsb2TkcmfRyVX3pBnMFcV7oQPJkl9QevSCWr3W6A=="
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
        />
      </head>
      <body
        className="overflow-x-clip bg-void text-paper"
        suppressHydrationWarning
      >
        <SmoothScroll />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <AuthProvider>
          <Suspense fallback={null}>
            <Navigation />
          </Suspense>
          <ProfileOnboardingGate />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
