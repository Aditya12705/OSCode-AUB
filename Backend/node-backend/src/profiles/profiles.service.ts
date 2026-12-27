import { Injectable, Logger } from '@nestjs/common';
import { EVENT_INCLUDE, toEventResponse } from '../events/event.mapper.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  ImageFile,
  StorageService,
} from '../storage/storage.service.js';
import { formatLocalDateTime, nowLocal } from '../common/datetime.js';
import {
  userNotFound,
  profileConflict,
  profileNotFoundForUser,
} from '../common/exceptions.js';
import {
  AcademicDetailsUpdateDto,
  EnrollmentNumberUpdateDto,
  ProfileNameUpdateDto,
  ProfileRequestDto,
} from './profile.dto.js';
import {
  PROFILE_INCLUDE,
  ProfileResponse,
  toProfileResponse,
} from './profile.mapper.js';
import { resolveAcademicReferences } from './profile.resolver.js';
import { AttendanceTokenService } from '../attendance/attendance-token.service.js';

@Injectable()
export class ProfilesService {
  private readonly logger = new Logger(ProfilesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly attendanceTokenService: AttendanceTokenService,
  ) {}

  async registrationHistory(userId: string) {
    const rows = await this.prisma.events.findMany({
      where: {
        status: { in: ['PUBLISHED', 'COMPLETED', 'UPCOMING'] },
        event_registrations: { some: { user_id: userId } },
      },
      include: {
        ...EVENT_INCLUDE,
        event_registrations: { where: { user_id: userId } },
        attendances: { where: { user_id: userId }, select: { status: true } },
        _count: { select: { event_registrations: true } },
      },
      orderBy: { start_at: 'asc' },
    });
    return rows.flatMap((row) => {
      const registration = row.event_registrations[0];
      if (!registration) return [];
      const event = toEventResponse(row, row._count.event_registrations);
      return [{
        event,
        registration: {
          registrationId: Number(registration.registration_id),
          eventId: event.eventId,
          eventTitle: event.title,
          eventStartAt: event.startAt,
          registeredAt: formatLocalDateTime(registration.registered_at),
          status: registration.status,
        },
        attended: row.attendances.some((record) => record.status === 'PRESENT'),
      }];
    });
  }

  async getPersonalQr(userId: string) {
    const profile = await this.findProfile(userId);
    const issuedAt = nowLocal();
    return {
      token: this.attendanceTokenService.signPersonal(
        userId,
        issuedAt,
        Number(profile.version ?? 0),
      ),
      issuedAt: formatLocalDateTime(issuedAt),
      version: Number(profile.version ?? 0),
    };
  }

  async getByUserIdOptional(userId: string): Promise<ProfileResponse | null> {
    const profile = await this.prisma.profiles.findUnique({
      where: { id: userId },
      include: PROFILE_INCLUDE,
    });
    return profile ? toProfileResponse(profile) : null;
  }

  async getByUserId(userId: string): Promise<ProfileResponse> {
    return toProfileResponse(await this.findProfile(userId));
  }

  async create(
    userId: string,
    request: ProfileRequestDto,
    image?: ImageFile,
  ): Promise<ProfileResponse> {
    const user = await this.prisma.public_users.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw userNotFound();
    }
    if (await this.prisma.profiles.findUnique({ where: { id: userId } })) {
      throw profileConflict('A profile already exists for this user');
    }
    await this.ensureEnrollmentAvailable(request.enrollmentNumber);
    const refs = await resolveAcademicReferences(
      this.prisma,
      request.courseId,
      request.departmentId,
      request.specializationId,
      request.academicYearId,
      request.customCourseName,
      request.customDepartmentName,
    );
    const now = nowLocal();
    try {
      await this.prisma.profiles.create({
        data: {
          id: userId,
          full_name: request.fullName,
          enrollment_number: request.enrollmentNumber,
          phone_number: request.phoneNumber,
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
      this.mapProfileWriteError(error);
    }
    const profile = await this.findProfile(userId);
    if (image && image.size > 0 && image.buffer.length > 0) {
      try {
        return await this.uploadProfileImage(userId, image);
      } catch (error) {
        // Java create() is transactional: a failed image upload rolls back the new profile.
        await this.prisma.profiles
          .delete({ where: { id: userId } })
          .catch(() => undefined);
        throw error;
      }
    }
    return toProfileResponse(profile);
  }

  async updateName(
    userId: string,
    request: ProfileNameUpdateDto,
  ): Promise<ProfileResponse> {
    const profile = await this.findProfile(userId);
    if (profile.full_name === request.fullName) {
      return toProfileResponse(profile);
    }
    await this.prisma.profiles.update({
      where: { id: profile.id },
      data: {
        full_name: request.fullName,
        updated_at: nowLocal(),
        version: { increment: 1 },
      },
    });
    return this.getByUserId(userId);
  }

  async updateEnrollmentNumber(
    userId: string,
    request: EnrollmentNumberUpdateDto,
  ): Promise<ProfileResponse> {
    await this.findProfile(userId);
    const existing = await this.prisma.profiles.findUnique({
      where: { enrollment_number: request.enrollmentNumber },
    });
    if (existing && existing.id !== userId) {
      throw profileConflict('Enrollment number is already in use');
    }
    const profile = await this.findProfile(userId);
    if (profile.enrollment_number === request.enrollmentNumber) {
      return toProfileResponse(profile);
    }
    try {
      await this.prisma.profiles.update({
        where: { id: userId },
        data: {
          enrollment_number: request.enrollmentNumber,
          updated_at: nowLocal(),
          version: { increment: 1 },
        },
      });
    } catch (error) {
      this.mapProfileWriteError(error);
    }
    return this.getByUserId(userId);
  }

  async updatePhoneNumber(
    userId: string,
    phoneNumber: string,
  ): Promise<ProfileResponse> {
    const profile = await this.findProfile(userId);
    if (profile.phone_number === phoneNumber) {
      return toProfileResponse(profile);
    }
    await this.prisma.profiles.update({
      where: { id: userId },
      data: {
        phone_number: phoneNumber,
        updated_at: nowLocal(),
        version: { increment: 1 },
      },
    });
    return this.getByUserId(userId);
  }

  async updateAcademicDetails(
    userId: string,
    request: AcademicDetailsUpdateDto,
  ): Promise<ProfileResponse> {
    const profile = await this.findProfile(userId);
    const refs = await resolveAcademicReferences(
      this.prisma,
      request.courseId,
      request.departmentId,
      request.specializationId,
      request.academicYearId,
      request.customCourseName,
      request.customDepartmentName,
    );
    if (
      profile.course_id === refs.courseId &&
      profile.department_id === refs.departmentId &&
      profile.specialization_id === refs.specializationId &&
      profile.academic_year_id === refs.academicYearId
    ) {
      return toProfileResponse(profile);
    }
    try {
      await this.prisma.profiles.update({
        where: { id: userId },
        data: {
          course_id: refs.courseId,
          department_id: refs.departmentId,
          specialization_id: refs.specializationId,
          academic_year_id: refs.academicYearId,
          updated_at: nowLocal(),
          version: { increment: 1 },
        },
      });
    } catch (error) {
      this.mapProfileWriteError(error);
    }
    return this.getByUserId(userId);
  }

  async uploadProfileImage(
    userId: string,
    image: ImageFile | undefined,
  ): Promise<ProfileResponse> {
    const profile = await this.findProfile(userId);
    const uploaded = await this.storage.uploadProfileImage(userId, image as ImageFile);
    const oldKey = profile.avatar_key;
    try {
      await this.prisma.profiles.update({
        where: { id: userId },
        data: {
          avatar_url: uploaded.imageUrl,
          avatar_key: uploaded.imageKey,
          updated_at: nowLocal(),
          version: { increment: 1 },
        },
      });
      if (oldKey) {
        await this.cleanupImage(oldKey);
      }
      return this.getByUserId(userId);
    } catch (error) {
      try {
        await this.storage.deleteProfileImage(uploaded.imageKey);
      } catch {
        // ignore secondary cleanup error
      }
      if (error instanceof Error) {
        throw error;
      }
      throw error;
    }
  }

  async deleteProfileImage(userId: string): Promise<void> {
    const profile = await this.findProfile(userId);
    const oldKey = profile.avatar_key;
    if (!oldKey) {
      return;
    }
    await this.prisma.profiles.update({
      where: { id: userId },
      data: {
        avatar_url: null,
        avatar_key: null,
        updated_at: nowLocal(),
        version: { increment: 1 },
      },
    });
    await this.cleanupImage(oldKey);
  }

  async findProfile(userId: string) {
    const profile = await this.prisma.profiles.findUnique({
      where: { id: userId },
      include: PROFILE_INCLUDE,
    });
    if (!profile) {
      throw profileNotFoundForUser(userId);
    }
    return profile;
  }

  private async ensureEnrollmentAvailable(enrollmentNumber: string) {
    if (
      await this.prisma.profiles.findUnique({
        where: { enrollment_number: enrollmentNumber },
      })
    ) {
      throw profileConflict('Enrollment number is already in use');
    }
  }

  private mapProfileWriteError(error: unknown): never {
    const code = (error as { code?: string } | null)?.code;
    if (code === 'P2002' || code === 'P2003' || code === 'P2004' || code === 'P2014') {
      throw profileConflict(
        'Profile conflicts with an existing profile or academic option',
      );
    }
    throw error;
  }

  private async cleanupImage(objectKey: string) {
    try {
      await this.storage.deleteProfileImage(objectKey);
    } catch (error) {
      this.logger.error(
        `Could not delete replaced profile image with key ${objectKey}`,
        error as Error,
      );
    }
  }
}
