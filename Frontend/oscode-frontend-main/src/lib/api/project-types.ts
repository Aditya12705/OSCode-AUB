export type ProjectDto = {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  githubUrl: string | null;
  liveDemoUrl: string | null;
  technologies: string[];
  eventId: number;
  eventName: string | null;
  builtBy: { id: string; name: string | null }[];
  createdBy: { id: string; name: string | null };
  createdAt: string;
  updatedAt: string;
};
