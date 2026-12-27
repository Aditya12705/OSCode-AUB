"use client";

import dynamic from "next/dynamic";

const AdminEventsWorkspace = dynamic(
  () => import("./admin-events-workspace").then((module) => module.AdminEventsWorkspace),
  {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-ink/55">Loading event management…</p>,
  },
);

export function AdminEventsLoader() {
  return <AdminEventsWorkspace />;
}
