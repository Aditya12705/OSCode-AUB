import type { Metadata } from "next";
import { PublicProjectsPage } from "@/features/projects/public-projects-page";
import { siteData } from "@/content/site-data";

export const metadata: Metadata = {
  title: "Projects",
  description: `Student projects built at ${siteData.brand.fullTitle}.`,
};

export default function ProjectsPage() {
  return <PublicProjectsPage />;
}
