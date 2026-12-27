import { adminApiRequest } from "@/features/admin/admin-api";
import { isDemoMode } from "@/lib/demo-events";
import { demoGalleryPhotos } from "@/lib/admin-content-demo";

export type GalleryDto = {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  eventId: number;
  eventName: string | null;
  uploadedBy: { id: string; name: string | null };
  createdAt: string;
  updatedAt: string;
};

export type GalleryInput = {
  title: string;
  description?: string | null;
  eventId: number;
};

export type GalleryPage = {
  content: GalleryDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

const adminBase = "/api/admin/gallery";

function demoGalleryRecords(): GalleryDto[] {
  return demoGalleryPhotos.map((photo, index) => ({
    id: index + 1,
    title: photo.caption,
    description: null,
    imageUrl: photo.imageUrl ?? null,
    eventId: 101,
    eventName: "DEMO: Intro to Open Source",
    uploadedBy: { id: "demo-admin", name: "Demo Admin" },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

export async function getPublicGallery(page = 0, size = 20): Promise<GalleryPage> {
  if (isDemoMode()) {
    const all = demoGalleryRecords();
    const start = page * size;
    const content = all.slice(start, start + size);
    return {
      content,
      page,
      size,
      totalElements: all.length,
      totalPages: Math.max(1, Math.ceil(all.length / size)),
      first: page === 0,
      last: start + size >= all.length,
    };
  }
  const response = await fetch(`/api/gallery?page=${page}&size=${size}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Gallery could not be loaded right now.");
  return (await response.json()) as GalleryPage;
}

export async function getAllPublicGallery(): Promise<GalleryDto[]> {
  const all: GalleryDto[] = [];
  let page = 0;
  while (true) {
    const result = await getPublicGallery(page, 100);
    all.push(...result.content);
    if (result.last || result.content.length === 0) return all;
    page += 1;
  }
}

export function getAdminGallery(page = 0, size = 20) {
  return adminApiRequest<GalleryPage>(`${adminBase}?page=${page}&size=${size}`);
}

export function createAdminGallery(input: GalleryInput) {
  return adminApiRequest<GalleryDto>(adminBase, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function updateAdminGallery(id: number, input: GalleryInput) {
  return adminApiRequest<GalleryDto>(`${adminBase}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function deleteAdminGallery(id: number) {
  return adminApiRequest<void>(`${adminBase}/${id}`, { method: "DELETE" });
}

export function uploadAdminGalleryImage(id: number, image: File) {
  const form = new FormData();
  form.append("image", image);
  return adminApiRequest<GalleryDto>(`${adminBase}/${id}/image`, {
    method: "POST",
    body: form,
  });
}

export function removeAdminGalleryImage(id: number) {
  return adminApiRequest<void>(`${adminBase}/${id}/image`, { method: "DELETE" });
}
