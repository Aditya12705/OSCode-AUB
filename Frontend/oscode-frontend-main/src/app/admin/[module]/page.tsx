import { AdminModuleLoader } from "@/features/admin/admin-module-loader";
import { adminNavigation } from "@/features/admin/navigation";

// The admin workspace renders client-side behind an auth gate, so it cannot
// render during instant-navigation prefetch validation.
export const instant = false;

export function generateStaticParams() {
  return adminNavigation.filter((entry) => entry.key !== "dashboard" && entry.key !== "profiles" && entry.key !== "events" && entry.key !== "registrations" && entry.key !== "attendance" && entry.key !== "team").map(({ key }) => ({ module: key }));
}

export default async function AdminModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const item = adminNavigation.find((entry) => entry.key === module);
  if (!item || module === "dashboard" || module === "profiles" || module === "registrations" || module === "attendance" || module === "team") {
    return <main className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-8"><h2 className="font-display text-2xl font-bold">Admin module not found</h2></main>;
  }
  return <AdminModuleLoader module={module} />;
}
