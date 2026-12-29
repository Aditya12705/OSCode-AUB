import type { AcademicOption, ProfileInput, UserProfile } from "@/lib/api/types";
import type { EventPage, EventSpeaker, OsCodeEvent } from "@/lib/api/event-types";
import type {
  AdminEventRegistration,
  RegistrationPage,
} from "@/lib/api/registrations";
import type {
  AdminAttendancePage,
  AdminAttendanceRecord,
  AttendanceSession,
} from "@/lib/api/attendance";
import { isDemoMode } from "@/lib/demo-events";
import type { AdminRole, AdminUsersPage, AdminUserEntry } from "@/lib/api/admin-users";
import type { TeamMemberDto } from "@/lib/api/team";
import type { ProjectDto } from "@/lib/api/project-types";
import { demoProjects as demoProjectSource, demoGalleryPhotos as demoGallerySource } from "@/lib/admin-content-demo";
import type { GalleryDto } from "@/lib/api/gallery";

const now = Date.now();
const iso = (days: number, hour = 10) => {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

export const demoCourses: AcademicOption[] = [
  { id: 1, name: "B.Tech", parentId: null },
  { id: 2, name: "BCA", parentId: null },
];
export const demoDepartments: AcademicOption[] = [
  { id: 11, name: "Computer Science & Engineering", parentId: 1 },
  { id: 12, name: "Computer Science", parentId: 2 },
  { id: 13, name: "Biotechnology", parentId: 1 },
  { id: 14, name: "Embedded System & VLSI", parentId: 1 },
  { id: 15, name: "Electrical & Electronics Engineering", parentId: 1 },
  { id: 16, name: "Other", parentId: 1 },
];
export const demoSpecializations: AcademicOption[] = [
  { id: 21, name: "Cyber Security", parentId: 11 },
  { id: 22, name: "Artificial Intelligence & Machine Learning", parentId: 11 },
  { id: 23, name: "Cloud Computing", parentId: 11 },
  { id: 24, name: "Data Analytics", parentId: 11 },
  { id: 25, name: "DevOps", parentId: 11 },
  { id: 26, name: "Full Stack Development", parentId: 11 },
  { id: 27, name: "Internet of Things", parentId: 11 },
  { id: 28, name: "Robotics", parentId: 11 },
  { id: 29, name: "Electric Vehicle Technology", parentId: 15 },
];
export const demoYears: AcademicOption[] = [
  { id: 31, name: "1st Year", parentId: null },
  { id: 32, name: "2nd Year", parentId: null },
  { id: 33, name: "3rd Year", parentId: null },
  { id: 34, name: "4th Year", parentId: null },
];

const baseProfile = (index: number, overrides: Partial<UserProfile>): UserProfile => ({
  userId: `demo-user-${index}`,
  fullName: `Demo Student ${index}`,
  enrollmentNumber: `AUB2026${1000 + index}`,
  collegeEmail: `demo${index}@amity.edu`,
  phoneNumber: `+91 90000 0000${index}`,
  avatarUrl: null,
  course: demoCourses[0],
  department: demoDepartments[0],
  specialization: null,
  academicYear: demoYears[0],
  createdAt: iso(-30 + index),
  ...overrides,
});

export const demoProfiles: UserProfile[] = [
  baseProfile(1, {
    fullName: "Aarav Demo",
    enrollmentNumber: "AUB20260001",
    collegeEmail: "aarav.demo@amity.edu",
    academicYear: demoYears[1],
  }),
  baseProfile(2, {
    fullName: "Meera Demo",
    enrollmentNumber: "AUB20260002",
    collegeEmail: "meera.demo@amity.edu",
    course: demoCourses[1],
    department: demoDepartments[1],
    academicYear: demoYears[2],
  }),
  baseProfile(3, {
    fullName: "Kabir Demo",
    enrollmentNumber: "AUB20260003",
    collegeEmail: "kabir.demo@amity.edu",
    academicYear: demoYears[3],
  }),
  baseProfile(4, {
    fullName: "Ananya Demo",
    enrollmentNumber: "AUB20260004",
    collegeEmail: "ananya.demo@amity.edu",
    academicYear: demoYears[0],
  }),
];

const demoAdminProfile = {
  ...baseProfile(0, {}),
  userId: "demo-admin",
  fullName: "Demo Admin",
  enrollmentNumber: "DEMO-ADMIN-001",
  collegeEmail: "demo.admin@amity.edu",
  academicYear: demoYears[3],
};

export const demoAdminRoles: AdminRole[] = [
  { roleId: 1, roleName: "ROLE_ADMIN" },
  { roleId: 2, roleName: "ROLE_USER" },
  { roleId: 3, roleName: "ROLE_EVENT_MANAGER" },
];

export const demoAdminUsers: AdminUserEntry[] = [
  {
    user: {
      id: "demo-admin",
      email: "demo.admin@amity.edu",
      accountStatus: "ACTIVE",
      roles: ["ROLE_ADMIN", "ROLE_USER"],
      createdAt: iso(-180),
      updatedAt: iso(-2),
    },
    profile: demoAdminProfile,
  },
  ...demoProfiles.map((profile, index) => ({
    user: {
      id: profile.userId,
      email: profile.collegeEmail ?? `demo${index + 1}@amity.edu`,
      accountStatus: index === 2 ? ("DISABLED" as const) : ("ACTIVE" as const),
      roles:
        index === 0
          ? ["ROLE_ADMIN", "ROLE_USER"]
          : index === 1
            ? ["ROLE_USER", "ROLE_EVENT_MANAGER"]
            : ["ROLE_USER"],
      createdAt: profile.createdAt,
      updatedAt: iso(-10 + index),
    },
    profile,
  })),
  ...Array.from({ length: 8 }, (_, index) => {
    const number = index + 5;
    const profile = baseProfile(number, {
      fullName: `Demo Member ${number}`,
      enrollmentNumber: `AUB2026${1000 + number}`,
      collegeEmail: `demo${number}@amity.edu`,
      course: index % 2 === 0 ? demoCourses[0] : demoCourses[1],
      department: index % 2 === 0 ? demoDepartments[0] : demoDepartments[1],
      academicYear: demoYears[index % demoYears.length],
      createdAt: iso(-20 + index),
    });
    return {
      user: {
        id: profile.userId,
        email: profile.collegeEmail ?? `demo${number}@amity.edu`,
        accountStatus: index === 5 ? ("DISABLED" as const) : ("ACTIVE" as const),
        roles: index === 4 ? ["ROLE_USER", "ROLE_EVENT_MANAGER"] : ["ROLE_USER"],
        createdAt: profile.createdAt,
        updatedAt: iso(-8 + index),
      },
      profile,
    };
  }),
  {
    user: {
      id: "demo-no-profile",
      email: "noprofile.demo@amity.edu",
      accountStatus: "ACTIVE",
      roles: ["ROLE_USER"],
      createdAt: iso(-4),
      updatedAt: iso(-1),
    },
    profile: null,
  },
];

const demoTeamStore: TeamMemberDto[] = [
  {
    id: 1,
    name: "Faculty Coordinator Placeholder",
    position: "Faculty Coordinator",
    department: "Computer Science",
    bio: "Demo placeholder for the faculty coordinator.",
    imageUrl: null,
    linkedinUrl: null,
    githubUrl: null,
    email: null,
    displayOrder: 0,
    createdAt: iso(-30),
    updatedAt: iso(-1),
  },
  {
    id: 2,
    name: "Placeholder Member 01",
    position: "Chapter Lead",
    department: "Computer Science",
    bio: "Demo team member.",
    imageUrl: null,
    linkedinUrl: "https://example.com/demo/linkedin",
    githubUrl: "https://example.com/demo/github",
    email: "demo1@amity.edu",
    displayOrder: 1,
    createdAt: iso(-20),
    updatedAt: iso(-1),
  },
  {
    id: 3,
    name: "Placeholder Member 02",
    position: "Design Lead",
    department: "Design",
    bio: null,
    imageUrl: null,
    linkedinUrl: null,
    githubUrl: null,
    email: null,
    displayOrder: 2,
    createdAt: iso(-10),
    updatedAt: iso(-1),
  },
];

const demoProjectStore: ProjectDto[] = demoProjectSource.map((project, index) => ({
  id: index + 1,
  title: project.title,
  description: project.summary || null,
  imageUrl: null,
  githubUrl: project.repoUrl || null,
  liveDemoUrl: project.liveUrl || null,
  technologies: project.stack.split(",").map((item) => item.trim()).filter(Boolean),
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
  createdAt: iso(-5 + index),
  updatedAt: iso(-1),
}));

const demoGalleryStore: GalleryDto[] = demoGallerySource.map((photo, index) => ({
  id: index + 1,
  title: photo.caption,
  description: null,
  imageUrl: null,
  eventId: 101,
  eventName: "DEMO: Intro to Open Source",
  uploadedBy: { id: "demo-admin", name: "Demo Admin" },
  createdAt: iso(-4 + index),
  updatedAt: iso(-1),
}));

function demoError(status: number, title: string, code?: string) {
  const error = new Error(title) as Error & { status?: number; code?: string };
  error.status = status;
  error.code = code;
  return error;
}

function makeEvent(
  eventId: number,
  title: string,
  daysFromNow: number,
  status: OsCodeEvent["status"],
  extra: Partial<OsCodeEvent> = {},
): OsCodeEvent {
  return {
    eventId,
    title,
    description: "Mock event for admin preview. No requests are sent to the live backend.",
    venue: "Amity University Bengaluru",
    hostedBy: [{ host_name: "OSCode Demo", img_url: null }],
    hostDescription: "Demo fixture",
    startAt: iso(daysFromNow, 10),
    endAt: iso(daysFromNow, 12),
    registrationDeadline: iso(daysFromNow - 1, 18),
    capacity: 60,
    total_registered: 12,
    bannerUrl: null,
    status,
    createdBy: "demo-admin",
    speakers: [],
    createdAt: iso(-20),
    updatedAt: iso(-1),
    ...extra,
  };
}

export const demoEvents: OsCodeEvent[] = [
  makeEvent(101, "DEMO: Intro to Open Source", 12, "PUBLISHED", {
    total_registered: 12,
  }),
  makeEvent(102, "DEMO: Git for Beginners", 24, "DRAFT", {
    total_registered: 0,
  }),
  makeEvent(103, "DEMO: Open Source Basics — past session", -20, "COMPLETED", {
    total_registered: 40,
  }),
  makeEvent(104, "DEMO: Build Night", 35, "CANCELLED", {
    total_registered: 5,
  }),
];

export const demoSpeaker: EventSpeaker = {
  speakerId: 1,
  name: "Demo Speaker",
  designation: "Open Source Mentor",
  organisation: "OSCode Demo",
  imageUrl: null,
};

export const demoRegistrations: AdminEventRegistration[] = [
  {
    registrationId: 501,
    eventId: 101,
    eventTitle: "DEMO: Intro to Open Source",
    eventStartAt: iso(12),
    eventVenue: "Amity University Bengaluru",
    registeredAt: iso(-3),
    status: "CONFIRMED",
    userId: "demo-user-1",
    userEmail: "aarav.demo@amity.edu",
  },
  {
    registrationId: 502,
    eventId: 101,
    eventTitle: "DEMO: Intro to Open Source",
    eventStartAt: iso(12),
    eventVenue: "Amity University Bengaluru",
    registeredAt: iso(-2),
    status: "CONFIRMED",
    userId: "demo-user-2",
    userEmail: "meera.demo@amity.edu",
  },
  {
    registrationId: 503,
    eventId: 103,
    eventTitle: "DEMO: Open Source Basics — past session",
    eventStartAt: iso(-20),
    eventVenue: "Amity University Bengaluru",
    registeredAt: iso(-28),
    status: "CONFIRMED",
    userId: "demo-user-3",
    userEmail: "kabir.demo@amity.edu",
  },
];

export const demoAttendance: AdminAttendanceRecord[] = [
  {
    attendanceId: 801,
    userId: "demo-user-1",
    studentName: "Aarav Demo",
    email: "aarav.demo@amity.edu",
    enrollmentNumber: "AUB20260001",
    markedAt: iso(-20),
    status: "PRESENT",
  },
];

export const demoSession: AttendanceSession = {
  sessionId: "demo-session-101",
  eventId: 101,
  active: true,
  token: ["demo", "preview", "value"].join("-"),
  tokenIssuedAt: iso(0, 10),
  tokenExpiresAt: iso(0, 12),
  createdAt: iso(-1),
  updatedAt: iso(0),
};

function pageOf<T>(items: T[], page: number, size: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  return {
    content: items.slice(page * size, page * size + size),
    page,
    size,
    totalElements: total,
    totalPages,
    first: page === 0,
    last: page >= totalPages - 1,
  };
}

function jsonBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== "string") return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Intercepts admin requests in local demo mode. Nothing touches the network. */
export async function demoAdminRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  if (!isDemoMode()) return null;
  const url = new URL(path, "http://demo.local");
  const pathname = url.pathname;
  const method = (init?.method ?? "GET").toUpperCase();

  // Academic options used by profile forms.
  if (pathname === "/api/v1/academic-options/courses") return demoCourses as T;
  if (pathname === "/api/v1/academic-options/academic-years") return demoYears as T;
  if (pathname === "/api/v1/academic-options/departments") return demoDepartments as T;
  if (pathname === "/api/v1/academic-options/specializations") return demoSpecializations as T;

  // Admin metrics
  if (pathname === "/api/admin/metrics") {
    return {
      events: demoEvents.length,
      members: demoProfiles.length,
      registrations: demoRegistrations.length,
      checkIns: demoAttendance.length,
    } as T;
  }

  // Admin gallery
  if (pathname === "/api/admin/gallery") {
    if (method === "GET") {
      const page = Number(url.searchParams.get("page") ?? 0);
      const size = Number(url.searchParams.get("size") ?? 20);
      return { ...pageOf([...demoGalleryStore], page, size) } as T;
    }
    if (method === "POST") {
      const body = jsonBody(init);
      const eventId = Number(body.eventId ?? 101);
      const event = demoEvents.find((item) => item.eventId === eventId);
      const next: GalleryDto = {
        id: Math.max(0, ...demoGalleryStore.map((item) => item.id)) + 1,
        title: String(body.title ?? "Demo photo"),
        description: typeof body.description === "string" ? body.description : null,
        imageUrl: null,
        eventId,
        eventName: event?.title ?? null,
        uploadedBy: { id: "demo-admin", name: "Demo Admin" },
        createdAt: iso(0),
        updatedAt: iso(0),
      };
      demoGalleryStore.unshift(next);
      return next as T;
    }
  }
  const galleryMatch = pathname.match(/^\/api\/admin\/gallery\/(\d+)(?:\/(.+))?$/);
  if (galleryMatch) {
    const id = Number(galleryMatch[1]);
    const rest = galleryMatch[2] ?? "";
    const entry = demoGalleryStore.find((item) => item.id === id);
    if (!entry) throw demoError(404, "Gallery entry not found", "GALLERY_NOT_FOUND");
    if (rest === "image" && method === "POST") {
      if (init?.body instanceof FormData) {
        const file = init.body.get("image");
        if (file instanceof File) entry.imageUrl = URL.createObjectURL(file);
      }
      entry.updatedAt = iso(0);
      return entry as T;
    }
    if (rest === "image" && method === "DELETE") {
      entry.imageUrl = null;
      entry.updatedAt = iso(0);
      return undefined as T;
    }
    if (method === "PUT") {
      const body = jsonBody(init);
      const eventId = Number(body.eventId ?? entry.eventId);
      const event = demoEvents.find((item) => item.eventId === eventId);
      entry.title = String(body.title ?? entry.title);
      entry.description = typeof body.description === "string" ? body.description : null;
      entry.eventId = eventId;
      entry.eventName = event?.title ?? entry.eventName;
      entry.updatedAt = iso(0);
      return entry as T;
    }
    if (method === "DELETE") {
      const index = demoGalleryStore.findIndex((item) => item.id === id);
      if (index >= 0) demoGalleryStore.splice(index, 1);
      return undefined as T;
    }
  }

  // Admin projects
  if (pathname === "/api/admin/projects") {
    if (method === "GET") {
      const page = Number(url.searchParams.get("page") ?? 0);
      const size = Number(url.searchParams.get("size") ?? 20);
      return { ...pageOf([...demoProjectStore], page, size) } as T;
    }
    if (method === "POST") {
      const body = jsonBody(init);
      const eventId = Number(body.eventId ?? 101);
      const event = demoEvents.find((item) => item.eventId === eventId);
      const next: ProjectDto = {
        id: Math.max(0, ...demoProjectStore.map((item) => item.id)) + 1,
        title: String(body.title ?? "Demo Project"),
        description: typeof body.description === "string" ? body.description : null,
        imageUrl: null,
        githubUrl: typeof body.githubUrl === "string" ? body.githubUrl : null,
        liveDemoUrl: typeof body.liveDemoUrl === "string" ? body.liveDemoUrl : null,
        technologies: Array.isArray(body.technologies) ? (body.technologies as string[]) : [],
        eventId,
        eventName: event?.title ?? null,
        builtBy: Array.isArray(body.builtBy)
          ? (body.builtBy as string[]).map((id) => ({
              id,
              name:
                demoAdminUsers.find((entry) => entry.user.id === id)?.profile?.fullName ??
                "Demo Member",
            }))
          : [],
        createdBy: { id: "demo-admin", name: "Demo Admin" },
        createdAt: iso(0),
        updatedAt: iso(0),
      };
      demoProjectStore.unshift(next);
      return next as T;
    }
  }
  const projectMatch = pathname.match(/^\/api\/admin\/projects\/(\d+)(?:\/(.+))?$/);
  if (projectMatch) {
    const id = Number(projectMatch[1]);
    const rest = projectMatch[2] ?? "";
    const entry = demoProjectStore.find((item) => item.id === id);
    if (!entry) throw demoError(404, "Project not found", "PROJECT_NOT_FOUND");
    if (rest === "image" && method === "POST") {
      if (init?.body instanceof FormData) {
        const file = init.body.get("image");
        if (file instanceof File) entry.imageUrl = URL.createObjectURL(file);
      }
      entry.updatedAt = iso(0);
      return entry as T;
    }
    if (rest === "image" && method === "DELETE") {
      entry.imageUrl = null;
      entry.updatedAt = iso(0);
      return undefined as T;
    }
    if (method === "PUT") {
      const body = jsonBody(init);
      const eventId = Number(body.eventId ?? entry.eventId);
      const event = demoEvents.find((item) => item.eventId === eventId);
      entry.title = String(body.title ?? entry.title);
      entry.description = typeof body.description === "string" ? body.description : null;
      entry.githubUrl = typeof body.githubUrl === "string" ? body.githubUrl : null;
      entry.liveDemoUrl = typeof body.liveDemoUrl === "string" ? body.liveDemoUrl : null;
      entry.technologies = Array.isArray(body.technologies) ? (body.technologies as string[]) : [];
      entry.eventId = eventId;
      entry.eventName = event?.title ?? entry.eventName;
      entry.builtBy = Array.isArray(body.builtBy)
        ? (body.builtBy as string[]).map((userId) => ({
            id: userId,
            name:
              demoAdminUsers.find((item) => item.user.id === userId)?.profile?.fullName ??
              "Demo Member",
          }))
        : [];
      entry.updatedAt = iso(0);
      return entry as T;
    }
    if (method === "DELETE") {
      const index = demoProjectStore.findIndex((item) => item.id === id);
      if (index >= 0) demoProjectStore.splice(index, 1);
      return undefined as T;
    }
  }

  // Admin team members
  if (pathname === "/api/admin/team-members") {
    if (method === "GET") {
      return [...demoTeamStore].sort(
        (a, b) => a.displayOrder - b.displayOrder || a.id - b.id,
      ) as T;
    }
    if (method === "POST") {
      const body = jsonBody(init);
      const next: TeamMemberDto = {
        id: Math.max(0, ...demoTeamStore.map((item) => item.id)) + 1,
        name: String(body.name ?? "Demo Member"),
        position: String(body.position ?? "Member"),
        department: String(body.department ?? "General"),
        bio: typeof body.bio === "string" ? body.bio : null,
        imageUrl: null,
        linkedinUrl: typeof body.linkedinUrl === "string" ? body.linkedinUrl : null,
        githubUrl: typeof body.githubUrl === "string" ? body.githubUrl : null,
        email: typeof body.email === "string" ? body.email : null,
        displayOrder: Number(body.displayOrder ?? 0),
        createdAt: iso(0),
        updatedAt: iso(0),
      };
      demoTeamStore.push(next);
      return next as T;
    }
  }
  const teamMemberMatch = pathname.match(/^\/api\/admin\/team-members\/(\d+)(?:\/(.+))?$/);
  if (teamMemberMatch) {
    const id = Number(teamMemberMatch[1]);
    const rest = teamMemberMatch[2] ?? "";
    const entry = demoTeamStore.find((item) => item.id === id);
    if (!entry) throw demoError(404, "Team member not found", "TEAM_MEMBER_NOT_FOUND");
    if (rest === "image" && method === "PUT") {
      if (init?.body instanceof FormData) {
        const file = init.body.get("image");
        if (file instanceof File) entry.imageUrl = URL.createObjectURL(file);
      }
      entry.updatedAt = iso(0);
      return entry as T;
    }
    if (rest === "image" && method === "DELETE") {
      entry.imageUrl = null;
      entry.updatedAt = iso(0);
      return undefined as T;
    }
    if (method === "PUT") {
      const body = jsonBody(init);
      entry.name = String(body.name ?? entry.name);
      entry.position = String(body.position ?? entry.position);
      entry.department = String(body.department ?? entry.department);
      entry.bio = typeof body.bio === "string" ? body.bio : null;
      entry.linkedinUrl = typeof body.linkedinUrl === "string" ? body.linkedinUrl : null;
      entry.githubUrl = typeof body.githubUrl === "string" ? body.githubUrl : null;
      entry.email = typeof body.email === "string" ? body.email : null;
      entry.displayOrder = Number(body.displayOrder ?? entry.displayOrder);
      entry.updatedAt = iso(0);
      return entry as T;
    }
    if (method === "DELETE") {
      const index = demoTeamStore.findIndex((item) => item.id === id);
      if (index >= 0) demoTeamStore.splice(index, 1);
      return undefined as T;
    }
  }

  // Admin users
  if (pathname === "/api/admin/users/roles") {
    return [...demoAdminRoles].sort((a, b) => a.roleName.localeCompare(b.roleName)) as T;
  }
  if (pathname === "/api/admin/users/by-email") {
    const email = (url.searchParams.get("email") ?? "").toLowerCase();
    const match = demoAdminUsers.find((entry) => entry.user.email.toLowerCase() === email);
    if (!match) throw demoError(404, "User not found", "USER_NOT_FOUND");
    return match.user as T;
  }
  if (pathname === "/api/admin/users") {
    const search = (url.searchParams.get("search") ?? "").trim().toLowerCase();
    const accountStatus = url.searchParams.get("accountStatus");
    const role = url.searchParams.get("role");
    const courseId = url.searchParams.get("courseId");
    const departmentId = url.searchParams.get("departmentId");
    const academicYearId = url.searchParams.get("academicYearId");
    const sortBy = url.searchParams.get("sortBy") ?? "email";
    const sortOrder = (url.searchParams.get("sortOrder") ?? "ASC").toUpperCase();
    const page = Number(url.searchParams.get("page") ?? 0);
    const size = Number(url.searchParams.get("size") ?? 20);
    let items = demoAdminUsers.filter((entry) => {
      const { user, profile } = entry;
      if (search) {
        const haystack = [
          user.email,
          profile?.fullName ?? "",
          profile?.enrollmentNumber ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      if (accountStatus && user.accountStatus !== accountStatus) return false;
      if (role && !user.roles.some((item) => item.toLowerCase() === role.toLowerCase())) return false;
      if (courseId && profile?.course.id !== Number(courseId)) return false;
      if (departmentId && profile?.department.id !== Number(departmentId)) return false;
      if (academicYearId && profile?.academicYear.id !== Number(academicYearId)) return false;
      return true;
    });
    items = [...items].sort((a, b) => {
      const get = (entry: AdminUserEntry) => {
        switch (sortBy) {
          case "id":
            return entry.user.id;
          case "accountStatus":
            return entry.user.accountStatus;
          case "createdAt":
            return entry.user.createdAt;
          case "updatedAt":
            return entry.user.updatedAt;
          default:
            return entry.user.email;
        }
      };
      const result = String(get(a)).localeCompare(String(get(b)));
      return sortOrder === "DESC" ? -result : result;
    });
    return { ...pageOf(items, page, size) } as AdminUsersPage as T;
  }
  const adminUserMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)(?:\/(.+))?$/);
  if (adminUserMatch) {
    const userId = decodeURIComponent(adminUserMatch[1]);
    const rest = adminUserMatch[2] ?? "";
    const entry = demoAdminUsers.find((item) => item.user.id === userId);
    if (rest === "roles" && method === "GET") {
      if (!entry) throw demoError(404, "User not found", "USER_NOT_FOUND");
      const assigned = new Set(entry.user.roles);
      return demoAdminRoles.filter((role) => assigned.has(role.roleName)) as T;
    }
    if (!entry) throw demoError(404, "User not found", "USER_NOT_FOUND");
    if (rest === "activate" && method === "PATCH") {
      entry.user.accountStatus = "ACTIVE";
      entry.user.updatedAt = iso(0);
      return entry.user as T;
    }
    if (rest === "disable" && method === "PATCH") {
      entry.user.accountStatus = "DISABLED";
      entry.user.updatedAt = iso(0);
      return entry.user as T;
    }
    if (rest === "roles" && method === "POST") {
      const body = jsonBody(init);
      const roleId = Number(body.roleId);
      const role = demoAdminRoles.find((item) => item.roleId === roleId);
      if (!role) throw demoError(404, "Role not found", "USER_ROLE_NOT_FOUND");
      if (!entry.user.roles.includes(role.roleName)) {
        entry.user.roles = [...entry.user.roles, role.roleName];
      }
      const assigned = new Set(entry.user.roles);
      return demoAdminRoles.filter((item) => assigned.has(item.roleName)) as T;
    }
    const roleRemove = rest.match(/^roles\/(\d+)$/);
    if (roleRemove && method === "DELETE") {
      const role = demoAdminRoles.find((item) => item.roleId === Number(roleRemove[1]));
      if (!role || !entry.user.roles.includes(role.roleName)) {
        throw demoError(404, "Role assignment not found", "USER_ROLE_NOT_FOUND");
      }
      entry.user.roles = entry.user.roles.filter((name) => name !== role.roleName);
      return undefined as T;
    }
    if (!rest && method === "GET") return entry as T;
  }

  // Profiles
  if (pathname === "/api/v1/admin/profiles") {
    if (method === "POST") return demoProfiles[0] as T;
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    const page = Number(url.searchParams.get("page") ?? 0);
    const size = Number(url.searchParams.get("size") ?? 20);
    const filtered = search
      ? demoProfiles.filter(
          (profile) =>
            profile.fullName.toLowerCase().includes(search) ||
            profile.enrollmentNumber.toLowerCase().includes(search),
        )
      : demoProfiles;
    return {
      ...pageOf(filtered, page, size),
    } as T;
  }
  const enrollmentMatch = pathname.match(/^\/api\/v1\/admin\/profiles\/enrollment\/(.+)$/);
  if (enrollmentMatch) {
    const value = decodeURIComponent(enrollmentMatch[1]).toLowerCase();
    const profile = demoProfiles.find(
      (item) => item.enrollmentNumber.toLowerCase() === value,
    );
    if (!profile) throw new Error("No profile matched that enrollment number.");
    return profile as T;
  }
  const profileMatch = pathname.match(/^\/api\/v1\/admin\/profiles\/([^/]+)(?:\/(.+))?$/);
  if (profileMatch) {
    const profile = demoProfiles.find((item) => item.userId === profileMatch[1]);
    if (!profile) throw new Error("Profile not found.");
    if (method === "DELETE") return undefined as T;
    if (method === "PATCH") {
      const body = jsonBody(init);
      if (profileMatch[2] === "name" && typeof body.fullName === "string") profile.fullName = body.fullName;
      if (profileMatch[2] === "enrollment-number" && typeof body.enrollmentNumber === "string") profile.enrollmentNumber = body.enrollmentNumber;
      if (profileMatch[2] === "college-email" && typeof body.collegeEmail === "string") profile.collegeEmail = body.collegeEmail;
      if (profileMatch[2] === "phone-number" && typeof body.phoneNumber === "string") profile.phoneNumber = body.phoneNumber;
    }
    return profile as T;
  }

  // Events
  if (pathname === "/api/admin/events") {
    if (method === "POST") {
      const next = makeEvent(
        110 + demoEvents.length,
        "DEMO: New draft event",
        21,
        "DRAFT",
      );
      demoEvents.unshift(next);
      return next as T;
    }
    const status = url.searchParams.get("status");
    const items = status
      ? demoEvents.filter((event) => event.status === status)
      : demoEvents;
    const page = Number(url.searchParams.get("page") ?? 0);
    const size = Number(url.searchParams.get("size") ?? 20);
    return { ...pageOf(items, page, size), page } as EventPage as T;
  }
  const eventMatch = pathname.match(/^\/api\/admin\/events\/(\d+)(?:\/(.+))?$/);
  if (
    eventMatch &&
    !eventMatch[2]?.startsWith("attendance") &&
    !eventMatch[2]?.startsWith("registrations")
  ) {
    const eventId = Number(eventMatch[1]);
    const rest = eventMatch[2] ?? "";
    const event = demoEvents.find((item) => item.eventId === eventId);
    if (!event) throw new Error("Event not found.");
    if (rest.startsWith("speakers")) {
      if (method === "GET") return [demoSpeaker] as T;
      if (method === "DELETE") return undefined as T;
      return demoSpeaker as T;
    }
    if (rest === "publish") return { ...event, status: "PUBLISHED" } as T;
    if (rest === "unpublish") return { ...event, status: "DRAFT" } as T;
    if (rest === "completed") return { ...event, status: "COMPLETED" } as T;
    if (rest === "cancel") return { ...event, status: "CANCELLED" } as T;
    if (method === "DELETE") {
      const index = demoEvents.findIndex((item) => item.eventId === eventId);
      if (index >= 0) demoEvents.splice(index, 1);
      return undefined as T;
    }
    return event as T;
  }

  // Registrations
  if (pathname === "/api/admin/registrations") {
    const page = Number(url.searchParams.get("page") ?? 0);
    const size = Number(url.searchParams.get("size") ?? 20);
    const eventId = url.searchParams.get("eventId");
    const items = eventId
      ? demoRegistrations.filter((item) => item.eventId === Number(eventId))
      : demoRegistrations;
    return { ...pageOf(items, page, size) } as RegistrationPage as T;
  }
  const eventRegsMatch = pathname.match(/^\/api\/admin\/events\/(\d+)\/registrations$/);
  if (eventRegsMatch) {
    const page = Number(url.searchParams.get("page") ?? 0);
    const size = Number(url.searchParams.get("size") ?? 20);
    const items = demoRegistrations.filter(
      (item) => item.eventId === Number(eventRegsMatch[1]),
    );
    return { ...pageOf(items, page, size) } as RegistrationPage as T;
  }
  const regMatch = pathname.match(/^\/api\/admin\/registrations\/(\d+)$/);
  if (regMatch) {
    const id = Number(regMatch[1]);
    if (method === "DELETE") {
      const index = demoRegistrations.findIndex((item) => item.registrationId === id);
      if (index >= 0) demoRegistrations.splice(index, 1);
      return undefined as T;
    }
    return demoRegistrations.find((item) => item.registrationId === id) as T;
  }

  // Attendance
  const attendanceMatch = pathname.match(
    /^\/api\/admin\/events\/(\d+)\/attendance(?:\/(.+))?$/,
  );
  if (attendanceMatch) {
    const eventId = Number(attendanceMatch[1]);
    const rest = attendanceMatch[2] ?? "";
    if (rest === "session") return { ...demoSession, eventId } as T;
    if (rest === "session/current") return { ...demoSession, eventId } as T;
    if (rest === "session/settings") {
      const body = jsonBody(init);
      return { ...demoSession, eventId, active: Boolean(body.active) } as T;
    }
    if (rest === "summary") {
      const totalConfirmedRegistrations = demoRegistrations.filter(
        (item) => item.eventId === eventId,
      ).length;
      const totalPresent = demoAttendance.length;
      return {
        totalConfirmedRegistrations,
        totalPresent,
        totalNotPresent: Math.max(0, totalConfirmedRegistrations - totalPresent),
      } as T;
    }
    if (rest === "scan") {
      return {
        message: "Demo check-in recorded locally. No backend was contacted.",
        studentName: demoProfiles[0].fullName,
        photoUrl: null,
        markedAt: iso(0, 11),
        alreadyMarked: false,
      } as T;
    }
    if (!rest) {
      const page = Number(url.searchParams.get("page") ?? 0);
      const size = Number(url.searchParams.get("size") ?? 20);
      return { ...pageOf(demoAttendance, page, size) } as AdminAttendancePage as T;
    }
    if (rest && /^\d+$/.test(rest) && method === "DELETE") {
      const id = Number(rest);
      const index = demoAttendance.findIndex((item) => item.attendanceId === id);
      if (index >= 0) demoAttendance.splice(index, 1);
      return undefined as T;
    }
    if (rest && method === "POST") {
      const profile =
        demoProfiles.find((item) => item.userId === rest) ?? demoProfiles[0];
      const value: AdminAttendanceRecord = {
        attendanceId: 820 + demoAttendance.length,
        userId: profile.userId,
        studentName: profile.fullName,
        email: profile.collegeEmail ?? "",
        enrollmentNumber: profile.enrollmentNumber,
        markedAt: iso(0, 11),
        status: "PRESENT",
      };
      demoAttendance.unshift(value);
      return {
        message: "Attendance marked in demo mode.",
        attendanceId: value.attendanceId,
        markedAt: value.markedAt,
        status: "PRESENT",
        alreadyMarked: false,
      } as T;
    }
  }

  return null;
}

export type DemoProfileInput = ProfileInput;
