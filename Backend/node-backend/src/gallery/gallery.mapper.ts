import { formatLocalDateTime } from '../common/datetime.js';

export interface GalleryResponse {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  eventId: number;
  eventName: string;
  uploadedBy: { id: string; name: string | null };
  createdAt: string;
  updatedAt: string;
}

export const GALLERY_INCLUDE = {
  events: true,
  users: { include: { profiles: true } },
} as const;

export function toGalleryResponse(row: {
  id: bigint; title: string; description: string | null; image_url: string | null;
  event_id: bigint; uploaded_by: string; created_at: Date; updated_at: Date;
  events: { title: string };
  users: { id: string; profiles: { full_name: string } | null };
}): GalleryResponse {
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description,
    imageUrl: row.image_url,
    eventId: Number(row.event_id),
    eventName: row.events.title,
    uploadedBy: {
      id: row.uploaded_by,
      name: row.users.profiles?.full_name ?? null,
    },
    createdAt: formatLocalDateTime(row.created_at),
    updatedAt: formatLocalDateTime(row.updated_at),
  };
}
