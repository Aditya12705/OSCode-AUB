import { formatLocalDateTime } from '../common/datetime.js';

export interface ProjectResponse {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  githubUrl: string | null;
  liveDemoUrl: string | null;
  technologies: string[];
  eventId: number;
  eventName: string;
  builtBy: Array<{ id: string; name: string | null }>;
  createdBy: { id: string; name: string | null };
  createdAt: string;
  updatedAt: string;
}

export const PROJECT_INCLUDE = {
  events: true,
  users: { include: { profiles: true } },
  project_students: {
    orderBy: { user_id: 'asc' },
    include: { users: { include: { profiles: true } } },
  },
  project_technologies: { orderBy: { technology_order: 'asc' } },
} as const;

export function toProjectResponse(row: {
  id: bigint; title: string; description: string | null; image_url: string | null;
  github_url: string | null; live_demo_url: string | null; event_id: bigint;
  created_by: string; created_at: Date; updated_at: Date;
  events: { title: string };
  users: { id: string; profiles: { full_name: string } | null };
  project_students: Array<{ users: { id: string; profiles: { full_name: string } | null } }>;
  project_technologies: Array<{ technology: string }>;
}): ProjectResponse {
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description,
    imageUrl: row.image_url,
    githubUrl: row.github_url,
    liveDemoUrl: row.live_demo_url,
    technologies: row.project_technologies.map((t) => t.technology),
    eventId: Number(row.event_id),
    eventName: row.events.title,
    builtBy: row.project_students.map((s) => ({
      id: s.users.id,
      name: s.users.profiles?.full_name ?? null,
    })),
    createdBy: {
      id: row.created_by,
      name: row.users.profiles?.full_name ?? null,
    },
    createdAt: formatLocalDateTime(row.created_at),
    updatedAt: formatLocalDateTime(row.updated_at),
  };
}
