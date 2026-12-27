import { AdminDashboardLoader } from "@/features/admin/admin-dashboard-loader";

/** Auth-gated admin workspace: children render only after the role check passes. */
export const instant = false;

export default function AdminDashboardPage() {
  return <AdminDashboardLoader />;
}
