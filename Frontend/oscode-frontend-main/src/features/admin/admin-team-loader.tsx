"use client";

import dynamic from "next/dynamic";

const AdminTeamWorkspace = dynamic(
  () => import("./admin-team-workspace").then((module) => module.AdminTeamWorkspace),
  {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-ink/55">Loading team management…</p>,
  },
);

export function AdminTeamLoader() {
  return <AdminTeamWorkspace />;
}
