import type { MetadataRoute } from "next";
import { hasTeamContent, siteData } from "@/content/site-data";

function baseUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!raw) return "http://localhost:3000";
  return raw.startsWith("http") ? raw.replace(/\/+$/, "") : `https://${raw}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = baseUrl();
  const routes = ["/", "/about", "/events", "/join", "/play", "/signin"];
  if (hasTeamContent) routes.push("/team");
  if (siteData.projects.length > 0) routes.push("/projects");
  if (siteData.gallery.length > 0) routes.push("/gallery");

  return routes.map((route) => ({
    url: `${origin}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "/events" ? "daily" : "weekly",
    priority: route === "/" ? 1 : 0.8,
  }));
}
