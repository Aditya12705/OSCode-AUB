import { adminApiRequest } from "@/features/admin/admin-api";
import type { ProfileInput, UserProfile } from "./types";

export type AdminProfilesPage = {
  content: UserProfile[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type AdminProfileListQuery = {
  page?: number;
  size?: number;
  sortBy?: "id" | "fullName" | "enrollmentNumber" | "createdAt" | "updatedAt";
  sortOrder?: "ASC" | "DESC";
  search?: string;
  courseId?: number;
  departmentId?: number;
  specializationId?: number;
  academicYearId?: number;
};

const collection = "/api/v1/admin/profiles";
const byId = (userId: string) => `${collection}/${encodeURIComponent(userId)}`;

export function getAdminProfiles(query: AdminProfileListQuery = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const suffix = params.size ? `?${params.toString()}` : "";
  return adminApiRequest<AdminProfilesPage>(`${collection}${suffix}`);
}

export function getAdminProfileByUserId(userId: string) {
  return adminApiRequest<UserProfile>(byId(userId));
}

export function getAdminProfileByEnrollment(enrollmentNumber: string) {
  return adminApiRequest<UserProfile>(`${collection}/enrollment/${encodeURIComponent(enrollmentNumber)}`);
}

export function createAdminProfile(userId: string, profile: ProfileInput, image?: File) {
  const form = new FormData();
  form.append("request", new Blob([JSON.stringify({ userId, profile })], { type: "application/json" }), "request.json");
  if (image) form.append("image", image);
  return adminApiRequest<UserProfile>(collection, { method: "POST", body: form });
}

export function updateAdminProfileName(userId: string, fullName: string) {
  return adminApiRequest<UserProfile>(`${byId(userId)}/name`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName }) });
}

export function updateAdminEnrollmentNumber(userId: string, enrollmentNumber: string) {
  return adminApiRequest<UserProfile>(`${byId(userId)}/enrollment-number`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enrollmentNumber }) });
}

export function updateAdminCollegeEmail(userId: string, collegeEmail: string) {
  return adminApiRequest<UserProfile>(`${byId(userId)}/college-email`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ collegeEmail }) });
}

export function updateAdminPhoneNumber(userId: string, phoneNumber: string) {
  return adminApiRequest<UserProfile>(`${byId(userId)}/phone-number`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phoneNumber }) });
}

export function updateAdminAcademicDetails(
  userId: string,
  profile: Pick<
    ProfileInput,
    "courseId" | "departmentId" | "customDepartmentName" | "specializationId" | "academicYearId"
  >,
) {
  return adminApiRequest<UserProfile>(`${byId(userId)}/academic-details`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
}

export function updateAdminProfileImage(userId: string, image: File) {
  const form = new FormData();
  form.append("image", image);
  return adminApiRequest<UserProfile>(`${byId(userId)}/profile-image`, { method: "PATCH", body: form });
}

export function deleteAdminProfileImage(userId: string) {
  return adminApiRequest<void>(`${byId(userId)}/profile-image`, { method: "DELETE" });
}

export function deleteAdminProfile(userId: string) {
  return adminApiRequest<void>(byId(userId), { method: "DELETE" });
}
