import { adminApiRequest } from "@/features/admin/admin-api";

export type AdminMetrics = {
  events: number;
  members: number;
  registrations: number;
  checkIns: number;
};

export function getAdminMetrics() {
  return adminApiRequest<AdminMetrics>("/api/admin/metrics");
}
