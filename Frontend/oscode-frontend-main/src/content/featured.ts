import { siteData } from "./site-data";

export type FeaturedItem = {
  title: string;
  summary?: string;
  href: string;
  image?: { src: string; alt: string; width: number; height: number };
  date?: string;
};

export const featured: {
  projects: FeaturedItem[];
  events: FeaturedItem[];
  community: FeaturedItem[];
} = {
  projects: siteData.projects.map((project) => ({
    title: project.title,
    summary: project.summary,
    href: project.repoUrl,
    image: project.image,
  })),
  events: [],
  community: [],
};
