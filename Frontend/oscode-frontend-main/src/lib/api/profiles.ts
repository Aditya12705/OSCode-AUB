import { apiRequest } from "./client";
import { apiRoutes } from "./routes";
import type { AcademicOption, PersonalQrToken, ProfileInput, UserProfile } from "./types";

export function getCurrentProfile() {
  return apiRequest<UserProfile | null>(apiRoutes.currentProfile);
}

export function getCourses() {
  return apiRequest<AcademicOption[]>(apiRoutes.courses).then((items) =>
    items
      .filter((item) => !/\be[\s-]?course\b/i.test(item.name))
      .sort((a, b) => {
        const rank = (name: string) => {
          const normalized = name.trim().toLowerCase();
          if (normalized.startsWith("ph.d")) return 100;
          if (normalized === "other") return 101;
          if (normalized === "b.tech") return 1;
          if (normalized === "b.sc") return 2;
          if (normalized === "bca") return 3;
          if (normalized === "m.sc") return 4;
          if (normalized === "m.tech") return 5;
          if (normalized === "mca") return 6;
          return 50;
        };
        return rank(a.name) - rank(b.name) || a.name.localeCompare(b.name);
      }),
  );
}

export function getAcademicYears() {
  return apiRequest<AcademicOption[]>(apiRoutes.academicYears).then((items) =>
    items
      .filter((item) =>
        /\b(?:1st|2nd|3rd|4th)\s+year\b/i.test(item.name) ||
        /^\s*year\s+[1-4]\s*$/i.test(item.name),
      )
      .sort((a, b) => {
        const rank = (name: string) => {
          const match = name.match(/\b([1-4])(?:st|nd|rd|th)?\b/i)
            ?? name.match(/year\s+([1-4])/i);
          return match ? Number(match[1]) : 99;
        };
        return rank(a.name) - rank(b.name) || a.name.localeCompare(b.name);
      }),
  );
}

export function getDepartments(courseId?: number) {
  const query = courseId === undefined ? "" : `?courseId=${encodeURIComponent(courseId)}`;
  return apiRequest<AcademicOption[]>(`${apiRoutes.departments}${query}`);
}

export function getSpecializations(departmentId?: number) {
  const query = departmentId === undefined ? "" : `?departmentId=${encodeURIComponent(departmentId)}`;
  return apiRequest<AcademicOption[]>(`${apiRoutes.specializations}${query}`);
}

export function createProfile(profile: ProfileInput, image?: File) {
  const form = new FormData();
  form.append("profile", new Blob([JSON.stringify(profile)], { type: "application/json" }), "profile.json");
  if (image) form.append("image", image);
  return apiRequest<UserProfile>(apiRoutes.currentProfile, { method: "POST", body: form });
}

export function updateProfileName(fullName: string) {
  return apiRequest<UserProfile>(apiRoutes.profileName, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName }) });
}

export function updateEnrollmentNumber(enrollmentNumber: string) {
  return apiRequest<UserProfile>(apiRoutes.profileEnrollmentNumber, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enrollmentNumber }) });
}

export function updateCollegeEmail(collegeEmail: string) {
  return apiRequest<UserProfile>(apiRoutes.profileCollegeEmail, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ collegeEmail }) });
}

export function updatePhoneNumber(phoneNumber: string) {
  return apiRequest<UserProfile>(apiRoutes.profilePhoneNumber, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phoneNumber }) });
}

export function updateAcademicDetails(input: Pick<ProfileInput, "courseId" | "departmentId" | "specializationId" | "academicYearId" | "customCourseName" | "customDepartmentName">) {
  return apiRequest<UserProfile>(apiRoutes.profileAcademicDetails, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
}

export function updateProfileImage(image: File) {
  const form = new FormData();
  form.append("image", image);
  return apiRequest<UserProfile>(apiRoutes.profileImage, { method: "PATCH", body: form });
}

export function deleteProfileImage() {
  return apiRequest<void>(apiRoutes.profileImage, { method: "DELETE" });
}

export function getMyPersonalQr() {
  return apiRequest<PersonalQrToken>(apiRoutes.profileQr);
}
