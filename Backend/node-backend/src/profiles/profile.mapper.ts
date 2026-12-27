import { formatLocalDateTime } from '../common/datetime.js';

export interface AcademicOptionResponse {
  id: number;
  name: string;
  parentId: number | null;
}

export interface ProfileResponse {
  userId: string;
  fullName: string;
  enrollmentNumber: string;
  phoneNumber: string | null;
  avatarUrl: string | null;
  course: AcademicOptionResponse;
  department: AcademicOptionResponse;
  specialization: AcademicOptionResponse | null;
  academicYear: AcademicOptionResponse;
  createdAt: string;
}

interface ProfileRow {
  id: string;
  full_name: string;
  enrollment_number: string;
  phone_number: string | null;
  avatar_url: string | null;
  created_at: Date;
  courses: { course_id: bigint; name: string };
  departments: { department_id: bigint; name: string; course_id: bigint };
  specializations: {
    specialization_id: bigint;
    name: string;
    department_id: bigint;
  } | null;
  academic_years: {
    academic_year_id: bigint;
    name: string;
    sort_order: number;
  };
}

export const PROFILE_INCLUDE = {
  courses: true,
  departments: true,
  specializations: true,
  academic_years: true,
} as const;

export function toProfileResponse(profile: ProfileRow): ProfileResponse {
  return {
    userId: profile.id,
    fullName: profile.full_name,
    enrollmentNumber: profile.enrollment_number,
    phoneNumber: profile.phone_number,
    avatarUrl: profile.avatar_url,
    course: {
      id: Number(profile.courses.course_id),
      name: profile.courses.name,
      parentId: null,
    },
    department: {
      id: Number(profile.departments.department_id),
      name: profile.departments.name,
      parentId: Number(profile.departments.course_id),
    },
    specialization: profile.specializations
      ? {
          id: Number(profile.specializations.specialization_id),
          name: profile.specializations.name,
          parentId: Number(profile.specializations.department_id),
        }
      : null,
    academicYear: {
      id: Number(profile.academic_years.academic_year_id),
      name: profile.academic_years.name,
      parentId: Number(profile.academic_years.sort_order) >>> 0,
    },
    createdAt: formatLocalDateTime(profile.created_at),
  };
}
