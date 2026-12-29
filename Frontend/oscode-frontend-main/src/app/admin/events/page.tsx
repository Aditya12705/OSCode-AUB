import { AdminEventsLoader } from "@/features/admin/admin-events-loader";

// The admin workspace renders client-side behind an auth gate, so it cannot
// render during instant-navigation prefetch validation.
export const instant = false;

export default function AdminEventsPage() {
  return <AdminEventsLoader />;
}
