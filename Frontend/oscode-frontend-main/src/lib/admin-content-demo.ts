export type DemoTeamEntry = {
  id: string;
  name: string;
  role: string;
  kind: "member" | "coordinator" | "advisor";
  photoUrl?: string;
  github?: string;
  linkedin?: string;
  instagram?: string;
};

export type DemoProject = {
  id: string;
  title: string;
  summary: string;
  builders: string;
  stack: string;
  repoUrl: string;
  liveUrl?: string;
  imageUrl?: string;
};

export type DemoGalleryPhoto = {
  id: string;
  caption: string;
  date: string;
  color: string;
  imageUrl?: string;
};

export type DemoAnnouncement = {
  id: string;
  title: string;
  body: string;
  status: "DRAFT" | "PUBLISHED";
  pinned: boolean;
  date: string;
};

export const demoTeamEntries: DemoTeamEntry[] = [
  {
    id: "demo-team-1",
    name: "Placeholder Coordinator",
    role: "Faculty coordinator",
    kind: "coordinator",
  },
  {
    id: "demo-team-2",
    name: "Placeholder Member 01",
    role: "Chapter lead",
    kind: "member",
    github: "https://example.com/demo/github",
    linkedin: "https://example.com/demo/linkedin",
    instagram: "https://example.com/demo/instagram",
  },
  {
    id: "demo-team-3",
    name: "Placeholder Member 02",
    role: "Design lead",
    kind: "member",
  },
  {
    id: "demo-team-4",
    name: "Placeholder Member 03",
    role: "Events team",
    kind: "member",
  },
];

export const demoProjects: DemoProject[] = [
  {
    id: "demo-project-1",
    title: "Demo campus issue tracker",
    summary:
      "A mock project entry for previewing the admin project workspace. No backend is connected.",
    builders: "Placeholder Member 01, Placeholder Member 02",
    stack: "Next.js, PostgreSQL",
    repoUrl: "https://example.com/demo/repo",
    liveUrl: "https://example.com/demo/live",
  },
  {
    id: "demo-project-2",
    title: "Demo attendance dashboard",
    summary:
      "Another clearly labelled demo project used to review the project list and edit form.",
    builders: "Placeholder Member 03",
    stack: "React, Charts",
    repoUrl: "https://example.com/demo/repo-2",
  },
];

export const demoGalleryPhotos: DemoGalleryPhoto[] = [
  {
    id: "demo-photo-1",
    caption: "Demo workshop photo",
    date: "2026-02-10",
    color: "var(--color-surface)",
  },
  {
    id: "demo-photo-2",
    caption: "Demo build night photo",
    date: "2026-02-18",
    color: "var(--color-surface)",
  },
  {
    id: "demo-photo-3",
    caption: "Demo community meetup",
    date: "2026-03-02",
    color: "var(--color-surface)",
  },
];

export const demoAnnouncements: DemoAnnouncement[] = [
  {
    id: "demo-announcement-1",
    title: "Demo: Open source kickoff next week",
    body: "A placeholder announcement for checking the admin editor and public visibility controls.",
    status: "PUBLISHED",
    pinned: true,
    date: "2026-02-20",
  },
  {
    id: "demo-announcement-2",
    title: "Demo draft announcement",
    body: "This draft is only visible in the admin preview until it is published.",
    status: "DRAFT",
    pinned: false,
    date: "2026-02-24",
  },
];
