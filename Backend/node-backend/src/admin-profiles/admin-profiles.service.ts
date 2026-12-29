import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProfilesService } from '../profiles/profiles.service.js';
import { StorageService, ImageFile } from '../storage/storage.service.js';
import { nowLocal } from '../common/datetime.js';
import {
  invalidProfileQuery,
  profileConflict,
  profileNotFoundForEnrollment,
  profileNotFoundForUser,
  userNotFound,
} from '../common/exceptions.js';
import { AdminProfileCreateDto } from './admin-profile.dto.js';
import {
  PROFILE_INCLUDE,
  ProfileResponse,
  toProfileResponse,
} from '../profiles/profile.mapper.js';
import { resolveAcademicReferences } from '../profiles/profile.resolver.js';
import { PageResponse } from '../events/events.service.js';

const SORT_FIELDS: Record<string, string> = {
  id: 'id',
  fullName: 'full_name',
  enrollmentNumber: 'enrollment_number',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
};

@Injectable()
export class AdminProfilesService {
  private readonly logger = new Logger(AdminProfilesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly profiles: ProfilesService,
    private readonly storage: StorageService,
  ) {}

  async create(
    request: AdminProfileCreateDto,
    image?: ImageFile,
  ): Promise<ProfileResponse> {
    const userId = request.userId;
    const user = await this.prisma.public_users.findUnique({ where: { id: userId } });
    if (!user) {
      throw userNotFound();
    }
    if (await this.prisma.profiles.findUnique({ where: { id: userId } })) {
      throw profileConflict('A profile already exists for this user');
    }
    if (
      await this.prisma.profiles.findUnique({
        where: { enrollment_number: request.profile.enrollmentNumber },
      })
    ) {
      throw profileConflict('Enrollment number is already in use');
    }
    const details = request.profile;
    const refs = await resolveAcademicReferences(
      this.prisma,
      details.courseId,
      details.departmentId,
      details.specializationId,
      details.academicYearId,
      details.customCourseName,
      details.customDepartmentName,
    );
    const now = nowLocal();
    try {
      await this.prisma.profiles.create({
        data: {
          id: userId,
          full_name: details.fullName,
          enrollment_number: details.enrollmentNumber,
          phone_number: details.phoneNumber,
          course_id: refs.courseId,
          department_id: refs.departmentId,
          specialization_id: refs.specializationId,
          academic_year_id: refs.academicYearId,
          version: 0,
          created_at: now,
          updated_at: now,
        },
      });
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'P2002' || code === 'P2003' || code === 'P2014') {
        throw profileConflict(
          'Profile conflicts with an existing profile or academic option',
        );
      }
      throw error;
    }
    if (image && image.size > 0 && image.buffer.length > 0) {
      try {
        return await this.profiles.uploadProfileImage(userId, image);
      } catch (error) {
        await this.prisma.profiles
          .delete({ where: { id: userId } })
          .catch(() => undefined);
        throw error;
      }
    }
    return this.get(userId);
  }

  async list(params: {
    page: number;
    size: number;
    sortBy: string;
    sortOrder: string;
    search?: string;
    courseId?: number;
    departmentId?: number;
    specializationId?: number;
    academicYearId?: number;
  }): Promise<PageResponse<ProfileResponse>> {
    const {
      page,
      size,
      sortBy,
      sortOrder,
      search,
      courseId,
      departmentId,
      specializationId,
      academicYearId,
    } = params;
    if (page < 0 || size < 1 || size > 100) {
      throw invalidProfileQuery(
        'Page must be non-negative and size must be between 1 and 100',
      );
    }
    if (!SORT_FIELDS[sortBy]) {
      throw invalidProfileQuery('Unsupported profile sort field');
    }
    if (search !== undefined && search.length > 150) {
      throw invalidProfileQuery('Search must be at most 150 characters');
    }
    if (!/^(ASC|DESC)$/i.test(sortOrder)) {
      throw invalidProfileQuery('Sort order must be ASC or DESC');
    }
    const direction = sortOrder.toUpperCase() === 'DESC' ? 'desc' : 'asc';
    const orderBy: Array<Record<string, string>> = [
      { [SORT_FIELDS[sortBy]]: direction },
    ];
    if (sortBy !== 'id') {
      orderBy.push({ id: direction });
    }
    const where: Record<string, unknown> = {};
    if (search !== undefined && search.trim().length > 0) {
      const term = search.trim();
      where.OR = [
        { full_name: { startsWith: term, mode: 'insensitive' } },
        { enrollment_number: { startsWith: term, mode: 'insensitive' } },
      ];
    }
    if (courseId !== undefined) where.course_id = BigInt(courseId);
    if (departmentId !== undefined) where.department_id = BigInt(departmentId);
    if (specializationId !== undefined) where.specialization_id = BigInt(specializationId);
    if (academicYearId !== undefined) where.academic_year_id = BigInt(academicYearId);

    const [totalElements, rows] = await Promise.all([
      this.prisma.profiles.count({ where }),
      this.prisma.profiles.findMany({
        where,
        include: PROFILE_INCLUDE,
        orderBy,
        skip: page * size,
        take: size,
      }),
    ]);
    const totalPages = size > 0 ? Math.ceil(totalElements / size) : 0;
    return {
      content: rows.map((row) =>
        toProfileResponse(row as unknown as Parameters<typeof toProfileResponse>[0]),
      ),
      page,
      size,
      totalElements,
      totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    };
  }

  async get(userId: string): Promise<ProfileResponse> {
    const profile = await this.prisma.profiles.findUnique({
      where: { id: userId },
      include: PROFILE_INCLUDE,
    });
    if (!profile) {
      throw profileNotFoundForUser(userId);
    }
    return toProfileResponse(
      profile as unknown as Parameters<typeof toProfileResponse>[0],
    );
  }

  async getByEnrollmentNumber(enrollmentNumber: string): Promise<ProfileResponse> {
    const profile = await this.prisma.profiles.findUnique({
      where: { enrollment_number: enrollmentNumber },
      include: PROFILE_INCLUDE,
    });
    if (!profile) {
      throw profileNotFoundForEnrollment(enrollmentNumber);
    }
    return toProfileResponse(
      profile as unknown as Parameters<typeof toProfileResponse>[0],
    );
  }

  async delete(userId: string): Promise<void> {
    const profile = await this.prisma.profiles.findUnique({
      where: { id: userId },
    });
    if (!profile) {
      throw profileNotFoundForUser(userId);
    }
    const oldKey = profile.avatar_key;
    await this.prisma.profiles.delete({ where: { id: userId } });
    if (oldKey) {
      try {
        await this.storage.deleteProfileImage(oldKey);
      } catch (error) {
        this.logger.error(
          `Could not delete replaced profile image with key ${oldKey}`,
          error as Error,
        );
      }
    }
  }
}
