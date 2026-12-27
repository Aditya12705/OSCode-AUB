"use client";

import dynamic from "next/dynamic";

const AdminDashboard = dynamic(() => import("./admin-dashboard"), {
  ssr: false,
  loading: () => <p role="status" className="text-sm text-ink/55">Loading admin dashboard…</p>,
});

export function AdminDashboardLoader() {
  return <AdminDashboard />;
}
