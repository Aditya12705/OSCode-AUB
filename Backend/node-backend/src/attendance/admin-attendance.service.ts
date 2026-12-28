import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { formatLocalDateTime, nowLocal } from '../common/datetime.js';
import {
  attendanceError,
  eventNotFound,
  eventRegistrationConflict,
  profileNotFoundForUser,
} from '../common/exceptions.js';
import { PageResponse } from '../events/events.service.js';
import { AttendanceTokenService } from './attendance-token.service.js';

export interface AdminAttendanceResponse {
  attendanceId: number;
  userId: string;
  studentName: string | null;
  email: string;
  enrollmentNumber: string | null;
  markedAt: string;
  status: string;
}

export interface AttendanceSummaryResponse {
  totalConfirmedRegistrations: number;
  totalPresent: number;
  totalNotPresent: number;
}

@Injectable()
export class AdminAttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly qrService: AttendanceTokenService,
  ) {}

  async scanPersonalQr(
    eventId: number,
    adminId: string,
    rawQr: string,
  ) {
    const claims = this.qrService.validatePersonal(rawQr);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT event_id FROM public.events WHERE event_id = ${BigInt(eventId)} FOR UPDATE`;
      const event = await tx.events.findUnique({ where: { event_id: BigInt(eventId) } });
      if (!event) throw eventNotFound(eventId);
      const now = nowLocal();
      if (event.status === 'COMPLETED') {
        throw attendanceError(409, 'EVENT_COMPLETED', 'Event is completed');
      }
      if (event.status !== 'PUBLISHED') {
        throw attendanceError(409, 'EVENT_NOT_PUBLISHED', 'Attendance requires a published event');
      }
      if (event.start_at.getTime() > now.getTime()) {
        throw attendanceError(409, 'EVENT_NOT_STARTED', 'Event has not started');
      }
      const registration = await tx.event_registrations.findFirst({
        where: { event_id: BigInt(eventId), user_id: claims.userId, status: 'CONFIRMED' },
      });
      if (!event.walk_in && !registration) {
        throw attendanceError(
          403,
          'CONFIRMED_REGISTRATION_REQUIRED',
          'A confirmed registration is required to mark attendance',
        );
      }
      const profile = await tx.profiles.findUnique({
        where: { id: claims.userId },
        include: { users: true },
      });
      if (!profile) throw profileNotFoundForUser(claims.userId);
      if (profile.users.account_status !== 'ACTIVE' || Number(profile.version) !== claims.version) {
        throw attendanceError(403, 'INVALID_PERSONAL_QR', 'Ask the student to reopen their QR code');
      }
      const inserted = await tx.$executeRaw`
        INSERT INTO public.attendances (event_id, user_id, marked_by, marked_at, status)
        VALUES (${BigInt(eventId)}, ${claims.userId}::uuid, ${adminId}::uuid, ${now}, 'PRESENT')
        ON CONFLICT (event_id, user_id) DO NOTHING
      `;
      const attendance = await tx.attendances.findFirst({
        where: { event_id: BigInt(eventId), user_id: claims.userId },
      });
      if (!attendance) throw new Error('Attendance insert did not produce a record');
      return {
        message: inserted === 0 ? 'Attendance was already marked' : 'Attendance marked successfully',
        studentName: profile.full_name,
        photoUrl: profile.avatar_url,
        markedAt: formatLocalDateTime(attendance.marked_at),
        alreadyMarked: inserted === 0,
      };
    });
  }

  async listForEvent(
    eventId: number,
    page: number,
    size: number,
    search?: string,
  ): Promise<PageResponse<AdminAttendanceResponse>> {
    await this.ensureEventExists(eventId);
    if (search !== undefined && search.length > 100) {
      throw attendanceError(
        400,
        'INVALID_ATTENDANCE_QUERY',
        'Search must not exceed 100 characters',
      );
    }
    const trimmed = search?.trim();
    const where: Record<string, unknown> = { event_id: BigInt(eventId) };
    if (trimmed) {
      where.OR = [
        { users_attendances_user_idTousers: { email: { contains: trimmed, mode: 'insensitive' } } },
        {
          users_attendances_user_idTousers: {
            profiles: {
              is: { full_name: { contains: trimmed, mode: 'insensitive' } },
            },
          },
        },
        {
          users_attendances_user_idTousers: {
            profiles: {
              is: {
                enrollment_number: { contains: trimmed, mode: 'insensitive' },
              },
            },
          },
        },
      ];
    }
    const [totalElements, rows] = await Promise.all([
      this.prisma.attendances.count({ where }),
      this.prisma.attendances.findMany({
        where,
        include: { users_attendances_user_idTousers: { include: { profiles: true } } },
        orderBy: [{ marked_at: 'desc' }, { attendance_id: 'desc' }],
        skip: page * size,
        take: size,
      }),
    ]);
    const content = rows.map((row) => ({
      attendanceId: Number(row.attendance_id),
      userId: row.user_id,
      studentName: row.users_attendances_user_idTousers.profiles?.full_name ?? null,
      email: row.users_attendances_user_idTousers.email,
      enrollmentNumber:
        row.users_attendances_user_idTousers.profiles?.enrollment_number ?? null,
      markedAt: formatLocalDateTime(row.marked_at),
      status: row.status,
    }));
    const totalPages = size > 0 ? Math.ceil(totalElements / size) : 0;
    return {
      content,
      page,
      size,
      totalElements,
      totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    };
  }

  async summary(eventId: number): Promise<AttendanceSummaryResponse> {
    await this.ensureEventExists(eventId);
    const [registered, present] = await Promise.all([
      this.prisma.event_registrations.count({
        where: { event_id: BigInt(eventId), status: 'CONFIRMED' },
      }),
      this.prisma.attendances.count({
        where: { event_id: BigInt(eventId), status: 'PRESENT' },
      }),
    ]);
    return {
      totalConfirmedRegistrations: registered,
      totalPresent: present,
      totalNotPresent: Math.max(0, registered - present),
    };
  }

  async manuallyMark(
    eventId: number,
    userId: string,
    adminId: string,
  ): Promise<{
    message: string;
    attendanceId: number;
    markedAt: string;
    status: string;
    alreadyMarked: boolean;
  }> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT event_id FROM public.events WHERE event_id = ${BigInt(eventId)} FOR UPDATE`;
      const event = await tx.events.findUnique({
        where: { event_id: BigInt(eventId) },
      });
      if (!event) {
        throw eventNotFound(eventId);
      }
      const now = nowLocal();
      if (event.status === 'COMPLETED') {
        throw attendanceError(409, 'EVENT_COMPLETED', 'Event is completed');
      }
      if (event.status !== 'PUBLISHED') {
        throw attendanceError(409, 'EVENT_NOT_PUBLISHED', 'Attendance requires a published event');
      }
      if (event.start_at.getTime() > now.getTime()) {
        throw attendanceError(409, 'EVENT_NOT_STARTED', 'Event has not started');
      }
      const registration = await tx.event_registrations.findFirst({
        where: { event_id: BigInt(eventId), user_id: userId, status: 'CONFIRMED' },
      });
      if (!event.walk_in && !registration) {
        throw attendanceError(
          403,
          'CONFIRMED_REGISTRATION_REQUIRED',
          'A confirmed registration is required to mark attendance',
        );
      }
      const profile = await tx.profiles.findUnique({ where: { id: userId } });
      if (!profile) {
        throw profileNotFoundForUser(userId);
      }
      const inserted = await tx.$executeRaw`
        INSERT INTO public.attendances (event_id, user_id, marked_by, marked_at, status)
        VALUES (${BigInt(eventId)}, ${userId}::uuid, ${adminId}::uuid, ${now}, 'PRESENT')
        ON CONFLICT (event_id, user_id) DO NOTHING
      `;
      if (inserted === 0) {
        throw eventRegistrationConflict(
          'Attendance has already been marked for this student',
        );
      }
      const attendance = await tx.attendances.findFirst({
        where: { event_id: BigInt(eventId), user_id: userId },
      });
      if (!attendance) {
        throw new Error('Attendance insert did not produce a record');
      }
      return {
        message: 'Attendance marked manually',
        attendanceId: Number(attendance.attendance_id),
        markedAt: formatLocalDateTime(attendance.marked_at),
        status: 'PRESENT',
        alreadyMarked: false,
      };
    });
  }

  async delete(eventId: number, attendanceId: number): Promise<void> {
    await this.ensureEventExists(eventId);
    const attendance = await this.prisma.attendances.findFirst({
      where: {
        attendance_id: BigInt(attendanceId),
        event_id: BigInt(eventId),
      },
    });
    if (!attendance) {
      throw attendanceError(
        404,
        'ATTENDANCE_NOT_FOUND',
        'Attendance record not found for this event',
      );
    }
    await this.prisma.attendances.delete({
      where: { attendance_id: attendance.attendance_id },
    });
  }

  private async ensureEventExists(eventId: number) {
    const event = await this.prisma.events.findUnique({
      where: { event_id: BigInt(eventId) },
    });
    if (!event) {
      throw eventNotFound(eventId);
    }
  }
}
