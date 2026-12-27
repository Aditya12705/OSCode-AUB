import { formatLocalDateTime } from '../common/datetime.js';
import { team_members } from '../generated/prisma/client.js';

export interface TeamMemberResponse {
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
}

export function toTeamMemberResponse(
  member: team_members,
): TeamMemberResponse {
  return {
    id: Number(member.id),
    name: member.name,
    position: member.position,
    department: member.department,
    bio: member.bio,
    imageUrl: member.image_url,
    linkedinUrl: member.linkedin_url,
    githubUrl: member.github_url,
    email: member.email,
    displayOrder: member.display_order,
    createdAt: formatLocalDateTime(member.created_at),
    updatedAt: formatLocalDateTime(member.updated_at),
  };
}
