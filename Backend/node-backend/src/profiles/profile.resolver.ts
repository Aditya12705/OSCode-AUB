import { PrismaService } from '../prisma/prisma.service.js';
import { invalidProfileInput } from '../common/exceptions.js';

export interface AcademicReferences {
  courseId: bigint;
  departmentId: bigint;
  specializationId: bigint | null;
  academicYearId: bigint;
}

export async function resolveAcademicReferences(
  prisma: PrismaService,
  courseId: number,
  departmentId: number,
  specializationId: number | undefined,
  academicYearId: number,
  customCourseName?: string,
  customDepartmentName?: string,
): Promise<AcademicReferences> {
  if (!Number.isSafeInteger(courseId) || courseId <= 0) {
    throw invalidProfileInput(`Course option not found: ${courseId}`);
  }
  if (!Number.isSafeInteger(departmentId) || departmentId <= 0) {
    throw invalidProfileInput(`Department option not found: ${departmentId}`);
  }
  if (!Number.isSafeInteger(academicYearId) || academicYearId <= 0) {
    throw invalidProfileInput(`Academic year option not found: ${academicYearId}`);
  }
  if (specializationId != null && (!Number.isSafeInteger(specializationId) || specializationId <= 0)) {
    throw invalidProfileInput(`Specialization option not found: ${specializationId}`);
  }
  let course = await prisma.courses.findUnique({
    where: { course_id: BigInt(courseId) },
  });
  if (!course) {
    throw invalidProfileInput(`Course option not found: ${courseId}`);
  }
  const isOtherCourse = /^other$/i.test(course.name);
  let department = await prisma.departments.findUnique({
    where: { department_id: BigInt(departmentId) },
  });
  if (!department || department.course_id !== course.course_id) {
    throw invalidProfileInput('Department does not belong to the selected course');
  }
  if (isOtherCourse) {
    if (!customCourseName?.trim() || !customDepartmentName?.trim()) {
      throw invalidProfileInput('Enter both your course and department');
    }
    if (['b.tech', 'b.sc', 'bca', 'm.sc', 'm.tech', 'mca', 'ph.d', 'other'].includes(customCourseName.trim().toLowerCase())) {
      throw invalidProfileInput('Select this course from the course list');
    }
    course = await prisma.courses.upsert({
      where: { name: customCourseName.trim() },
      update: {},
      create: { name: customCourseName.trim() },
    });
    const departmentName = customDepartmentName.trim();
    department = await prisma.departments.upsert({
      where: {
        course_id_name: {
          course_id: course.course_id,
          name: departmentName,
        },
      },
      update: {},
      create: {
        course_id: course.course_id,
        name: departmentName,
      },
    });
  } else if (/^other$/i.test(department.name)) {
    // "Other" in the branch list: the student types their own department.
    const departmentName = customDepartmentName?.trim();
    if (!departmentName) {
      throw invalidProfileInput('Enter your department or branch');
    }
    if (/^other$/i.test(departmentName)) {
      throw invalidProfileInput('Enter your department or branch');
    }
    department = await prisma.departments.upsert({
      where: {
        course_id_name: {
          course_id: course.course_id,
          name: departmentName,
        },
      },
      update: {},
      create: {
        course_id: course.course_id,
        name: departmentName,
      },
    });
  }
  let specialization: { specialization_id: bigint; department_id: bigint } | null =
    null;
  if (specializationId != null) {
    specialization = await prisma.specializations.findUnique({
      where: { specialization_id: BigInt(specializationId) },
    });
    if (!specialization) {
      throw invalidProfileInput(
        `Specialization option not found: ${specializationId}`,
      );
    }
  }
  const academicYear = await prisma.academic_years.findUnique({
    where: { academic_year_id: BigInt(academicYearId) },
  });
  if (!academicYear) {
    throw invalidProfileInput(`Academic year option not found: ${academicYearId}`);
  }
  if (department.course_id !== course.course_id) {
    throw invalidProfileInput('Department does not belong to the selected course');
  }
  if (specialization && specialization.department_id !== department.department_id) {
    throw invalidProfileInput(
      'Specialization does not belong to the selected department',
    );
  }
  return {
    courseId: course.course_id,
    departmentId: department.department_id,
    specializationId: specialization ? specialization.specialization_id : null,
    academicYearId: academicYear.academic_year_id,
  };
}
