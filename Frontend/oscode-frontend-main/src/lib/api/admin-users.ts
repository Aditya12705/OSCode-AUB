import { adminApiRequest } from "@/features/admin/admin-api";
import type { UserProfile } from "./types";

export type AdminAccountStatus = "ACTIVE" | "DISABLED";

export type AdminUser = {
  id: string;
  email: string;
  accountStatus: AdminAccountStatus;
  roles: string[];
  createdAt: string;
  updatedAt: string;
};

export type AdminUserEntry = {
  user: AdminUser;
  profile: UserProfile | null;
};

export type AdminUsersPage = {
  content: AdminUserEntry[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type AdminRole = {
  roleId: number;
  roleName: string;
};

export type AdminUsersQuery = {
  page?: number;
  size?: number;
  sortBy?: "id" | "email" | "accountStatus" | "createdAt" | "updatedAt";
  sortOrder?: "ASC" | "DESC";
  search?: string;
  accountStatus?: AdminAccountStatus;
  role?: string;
  courseId?: number;
  departmentId?: number;
  academicYearId?: number;
};

const collection = "/api/admin/users";
const userPath = (userId: string) => `${collection}/${encodeURIComponent(userId)}`;

export function getAdminUsers(query: AdminUsersQuery = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const suffix = params.toString();
  return adminApiRequest<AdminUsersPage>(
    suffix ? `${collection}?${suffix}` : collection,
  );
}

export async function getAllAdminUsers() {
  const all: AdminUserEntry[] = [];
  let page = 0;
  while (true) {
    const result = await getAdminUsers({
      page,
      size: 100,
      sortBy: "id",
      sortOrder: "ASC",
    });
    all.push(...result.content);
    if (result.last || result.content.length === 0) return all;
    page += 1;
  }
}

export function getAdminRoles() {
  return adminApiRequest<AdminRole[]>(`${collection}/roles`);
}

export function getAdminUserRoles(userId: string) {
  return adminApiRequest<AdminRole[]>(`${userPath(userId)}/roles`);
}

export function getAdminUserByEmail(email: string) {
  return adminApiRequest<AdminUser>(
    `${collection}/by-email?email=${encodeURIComponent(email)}`,
  );
}

export function activateAdminUser(userId: string) {
  return adminApiRequest<AdminUser>(`${userPath(userId)}/activate`, {
    method: "PATCH",
  });
}

export function disableAdminUser(userId: string) {
  return adminApiRequest<AdminUser>(`${userPath(userId)}/disable`, {
    method: "PATCH",
  });
}

export function assignAdminRole(userId: string, roleId: number) {
  return adminApiRequest<AdminRole[]>(`${userPath(userId)}/roles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roleId }),
  });
}

export function removeAdminRole(userId: string, roleId: number) {
  return adminApiRequest<void>(
    `${userPath(userId)}/roles/${encodeURIComponent(roleId)}`,
    { method: "DELETE" },
  );
}
