import { adminApiRequest } from "@/features/admin/admin-api";

export type TeamMemberDto = {
  id: number;
  name: string;
  position: string;
  department: string;
  bio: string | null;
  imageUrl: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  email: string | null;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type TeamMemberInput = {
  name: string;
  position: string;
  department: string;
  bio?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  email?: string | null;
  displayOrder: number;
};

const adminBase = "/api/admin/team-members";

export async function getPublicTeamMembers(): Promise<TeamMemberDto[]> {
  const response = await fetch("/api/team-members", {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error("The team could not be loaded right now.");
  }
  return (await response.json()) as TeamMemberDto[];
}

export function getAdminTeamMembers() {
  return adminApiRequest<TeamMemberDto[]>(adminBase);
}

export function createAdminTeamMember(input: TeamMemberInput) {
  return adminApiRequest<TeamMemberDto>(adminBase, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function updateAdminTeamMember(memberId: number, input: TeamMemberInput) {
  return adminApiRequest<TeamMemberDto>(`${adminBase}/${memberId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function deleteAdminTeamMember(memberId: number) {
  return adminApiRequest<void>(`${adminBase}/${memberId}`, { method: "DELETE" });
}

export function uploadAdminTeamMemberImage(memberId: number, image: File) {
  const form = new FormData();
  form.append("image", image);
  return adminApiRequest<TeamMemberDto>(`${adminBase}/${memberId}/image`, {
    method: "PUT",
    body: form,
  });
}

export function removeAdminTeamMemberImage(memberId: number) {
  return adminApiRequest<void>(`${adminBase}/${memberId}/image`, {
    method: "DELETE",
  });
}
