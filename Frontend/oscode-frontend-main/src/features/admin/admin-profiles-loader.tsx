"use client";

import dynamic from "next/dynamic";

const AdminProfilesWorkspace = dynamic(
  () => import("./admin-profiles-workspace").then((module) => module.AdminProfilesWorkspace),
  {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-ink/55">Loading profile management…</p>,
  },
);

export function AdminProfilesLoader() {
  return <AdminProfilesWorkspace />;
}
