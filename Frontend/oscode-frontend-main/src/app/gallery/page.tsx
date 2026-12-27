import type { Metadata } from "next";
import { PublicGalleryPage } from "@/features/gallery/public-gallery-page";
import { siteData } from "@/content/site-data";

export const metadata: Metadata = {
  title: "Gallery",
  description: `Photos from ${siteData.brand.fullTitle}.`,
};

export default function GalleryPage() {
  return <PublicGalleryPage />;
}
