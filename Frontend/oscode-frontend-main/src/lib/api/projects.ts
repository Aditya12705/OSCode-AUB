import { adminApiRequest } from "@/features/admin/admin-api";
import { isDemoMode } from "@/lib/demo-events";
import { demoProjects } from "@/lib/admin-content-demo";
import type { ProjectDto } from "./project-types";

export type { ProjectDto };

export type ProjectBuiltBy = { id: string; name: string | null };
export type ProjectCreatedBy = { id: string; name: string | null };

export type ProjectInput = {
  title: string;
  description?: string | null;
  githubUrl?: string | null;
  liveDemoUrl?: string | null;
  technologies?: string[];
  eventId: number;
  builtBy?: string[];
};

export type ProjectPage = {
  content: ProjectDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

const adminBase = "/api/admin/projects";

function demoProjectRecords(): ProjectDto[] {
  return demoProjects.map((project, index) => ({
    id: index + 1,
    title: project.title,
    description: project.summary || null,
    imageUrl: project.imageUrl || null,
    githubUrl: project.repoUrl || null,
    liveDemoUrl: project.liveUrl || null,
    technologies: project.stack
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    eventId: 101,
    eventName: "DEMO: Intro to Open Source",
    builtBy: project.builders
      .split(",")
      .map((name, builderIndex) => ({
        id: `demo-user-${builderIndex + 1}`,
        name: name.trim(),
      }))
      .filter((item) => item.name),
    createdBy: { id: "demo-admin", name: "Demo Admin" },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

export async function getPublicProjects(page = 0, size = 20): Promise<ProjectPage> {
  if (isDemoMode()) {
    const all = demoProjectRecords();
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
  const response = await fetch(`/api/projects?page=${page}&size=${size}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error("Projects could not be loaded right now.");
  }
  return (await response.json()) as ProjectPage;
}

export async function getAllPublicProjects(): Promise<ProjectDto[]> {
  const all: ProjectDto[] = [];
  let page = 0;
  while (true) {
    const result = await getPublicProjects(page, 100);
    all.push(...result.content);
    if (result.last || result.content.length === 0) return all;
    page += 1;
  }
}

export function getAdminProjects(page = 0, size = 20) {
  return adminApiRequest<ProjectPage>(`${adminBase}?page=${page}&size=${size}`);
}

export function createAdminProject(input: ProjectInput) {
  return adminApiRequest<ProjectDto>(adminBase, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function updateAdminProject(projectId: number, input: ProjectInput) {
  return adminApiRequest<ProjectDto>(`${adminBase}/${projectId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function deleteAdminProject(projectId: number) {
  return adminApiRequest<void>(`${adminBase}/${projectId}`, { method: "DELETE" });
}

export function uploadAdminProjectImage(projectId: number, image: File) {
  const form = new FormData();
  form.append("image", image);
  return adminApiRequest<ProjectDto>(`${adminBase}/${projectId}/image`, {
    method: "POST",
    body: form,
  });
}

export function removeAdminProjectImage(projectId: number) {
  return adminApiRequest<void>(`${adminBase}/${projectId}/image`, {
    method: "DELETE",
  });
}
