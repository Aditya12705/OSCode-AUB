export type ApplicationUser = {
  id: string;
  email: string;
  accountStatus: "ACTIVE" | "DISABLED";
  roles: string[];
  createdAt: string;
  updatedAt: string;
};

export type AcademicOption = {
  id: number;
  name: string;
  parentId: number | null;
};

export type UserProfile = {
  userId: string;
  fullName: string;
  enrollmentNumber: string;
  collegeEmail?: string;
  phoneNumber: string;
  avatarUrl: string | null;
  course: AcademicOption;
  department: AcademicOption;
  specialization: AcademicOption | null;
  academicYear: AcademicOption;
  createdAt: string;
};

export type ProfileInput = {
  fullName: string;
  enrollmentNumber: string;
  collegeEmail?: string;
  phoneNumber?: string;
  courseId: number;
  departmentId: number;
  customCourseName?: string;
  customDepartmentName?: string;
  specializationId: number | null;
  academicYearId: number;
};

export type PersonalQrToken = {
  token: string;
  issuedAt?: string;
  version?: number;
};

export type ProblemDetails = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  message?: string;
  error?: string;
  code?: string;
  errors?: Record<string, string>;
};
