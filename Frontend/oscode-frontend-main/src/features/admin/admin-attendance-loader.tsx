"use client";

import dynamic from "next/dynamic";

const AdminAttendanceWorkspace = dynamic(
  () => import("./admin-attendance-workspace").then((module) => module.AdminAttendanceWorkspace),
  {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-ink/55">Loading attendance management...</p>,
  },
);

export function AdminAttendanceLoader() {
  return <AdminAttendanceWorkspace />;
}
