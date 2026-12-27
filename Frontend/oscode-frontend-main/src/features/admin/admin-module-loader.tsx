"use client";

import dynamic from "next/dynamic";

const AdminModulePlaceholder = dynamic(
  () => import("./admin-module-placeholder").then((module) => module.AdminModulePlaceholder),
  {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-ink/55">Loading admin module…</p>,
  },
);

export function AdminModuleLoader({ module }: { module: string }) {
  return <AdminModulePlaceholder module={module} />;
}
