import type { MetadataRoute } from "next";

function baseUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!raw) return "http://localhost:3000";
  return raw.startsWith("http") ? raw.replace(/\/+$/, "") : `https://${raw}`;
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/profile"],
    },
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
