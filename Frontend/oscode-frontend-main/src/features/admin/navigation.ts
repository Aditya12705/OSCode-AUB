export const adminNavigation = [
  { label: "Dashboard", href: "/admin", key: "dashboard" },
  { label: "Live quizzes", href: "/admin/quizzes", key: "quizzes" },
  { label: "Members", href: "/admin/profiles", key: "profiles" },
  { label: "Event management", href: "/admin/events", key: "events" },
  { label: "Event registrations", href: "/admin/registrations", key: "registrations" },
  { label: "Attendance management", href: "/admin/attendance", key: "attendance" },
  { label: "Team management", href: "/admin/team", key: "team" },
  { label: "Project management", href: "/admin/projects", key: "projects" },
  { label: "Gallery management", href: "/admin/gallery", key: "gallery" },
  { label: "Announcements", href: "/admin/announcements", key: "announcements" },
  { label: "Contact / enquiries", href: "/admin/enquiries", key: "enquiries" },
] as const;

export function adminModuleTitle(key: string) {
  return adminNavigation.find((item) => item.key === key)?.label ?? "Admin module";
}
