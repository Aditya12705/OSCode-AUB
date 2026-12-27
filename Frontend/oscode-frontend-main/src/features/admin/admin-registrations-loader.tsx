"use client";

import dynamic from "next/dynamic";

const AdminRegistrationsWorkspace = dynamic(
  () => import("./admin-registrations-workspace").then((module) => module.AdminRegistrationsWorkspace),
  {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-ink/55">Loading event registrations…</p>,
  },
);

export function AdminRegistrationsLoader() {
  return <AdminRegistrationsWorkspace />;
}
