import {
  facultyCoordinator,
  teamMembers,
  type TeamMember,
} from "../../../data/team";
import { isDemoMode } from "@/lib/demo-events";

export type { TeamMember };

const DEMO_COORDINATOR: TeamMember = {
  name: "Faculty Coordinator Placeholder",
  role: "Demo placeholder · replace in data/team.ts",
};

const DEMO_MEMBERS: TeamMember[] = Array.from({ length: 30 }, (_, index) => {
  const number = String(index + 1).padStart(2, "0");
  const member: TeamMember = {
    name: `Placeholder Member ${number}`,
    role: `Demo placeholder · role ${number}`,
  };
  if (index === 0) {
    member.github = "https://example.com/demo/github";
    member.linkedin = "https://example.com/demo/linkedin";
    member.instagram = "https://example.com/demo/instagram";
  }
  if (index === 1) {
    member.photo = "/team/demo-placeholder-wide.png";
  }
  return member;
});

export type TeamDirectoryData = {
  coordinator: TeamMember | null;
  members: TeamMember[];
  isDemo: boolean;
};

/** Real people from data/team.ts; labelled placeholders only in demo mode. */
export function getTeamDirectory(): TeamDirectoryData {
  const hasReal = Boolean(facultyCoordinator) || teamMembers.length > 0;
  if (hasReal) {
    return {
      coordinator: facultyCoordinator,
      members: teamMembers,
      isDemo: false,
    };
  }
  if (isDemoMode()) {
    return {
      coordinator: DEMO_COORDINATOR,
      members: DEMO_MEMBERS,
      isDemo: true,
    };
  }
  return { coordinator: null, members: [], isDemo: false };
}
