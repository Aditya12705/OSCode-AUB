import type { UserProfile } from "@/lib/api/types";

/**
 * Required profile fields stored by the current backend:
 * name, enrollment number, phone number, branch (course + department), year.
 * College email is not stored by the backend yet and is intentionally omitted.
 */
export function getMissingProfileFields(profile: UserProfile | null): string[] {
  if (!profile) {
    return [
      "name",
      "enrollment number",
      "phone number",
      "branch / course",
      "year",
    ];
  }
  return [
    !profile.fullName?.trim() && "name",
    !profile.enrollmentNumber?.trim() && "enrollment number",
    !profile.phoneNumber?.trim() && "phone number",
    (!profile.course || !profile.department) && "branch / course",
    !profile.academicYear && "year",
  ].filter((item): item is string => Boolean(item));
}

export function isProfileComplete(profile: UserProfile | null): boolean {
  return profile !== null && getMissingProfileFields(profile).length === 0;
}
