import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AttendanceTokenService } from './attendance-token.service.js';
import { formatLocalDateTime, nowLocal } from '../common/datetime.js';
import {
  attendanceError,
  eventNotFound,
} from '../common/exceptions.js';

export interface AttendanceScanResponse {
  message: string;
  attendanceId: number;
  markedAt: string;
  status: string;
  alreadyMarked: boolean;
}

export interface MyAttendanceResponse {
  attendanceId: number;
  eventId: number;
  eventTitle: string;
  eventDate: string;
  markedAt: string;
  status: string;
}

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly qrService: AttendanceTokenService,
  ) {}

  async scan(
    studentId: string,
    rawQr: string,
  ): Promise<AttendanceScanResponse> {
    const claims = this.qrService.validate(rawQr);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT event_id FROM public.events WHERE event_id = ${BigInt(claims.eventId)} FOR UPDATE`;
      const event = await tx.events.findUnique({
        where: { event_id: BigInt(claims.eventId) },
      });
      if (!event) {
        throw eventNotFound(claims.eventId);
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
      await tx.$queryRaw`SELECT session_id FROM public.attendance_sessions WHERE event_id = ${BigInt(claims.eventId)} FOR UPDATE`;
      const session = await tx.attendance_sessions.findUnique({
        where: { event_id: BigInt(claims.eventId) },
      });
      const inactive = () =>
        attendanceError(
          409,
          'ATTENDANCE_SESSION_INACTIVE',
          'Attendance session is inactive or this QR code is no longer current',
        );
      if (
        !session ||
        !session.active ||
        session.session_id.toLowerCase() !== claims.sessionId ||
        !session.current_token_id ||
        session.current_token_id.toLowerCase() !== claims.jti ||
        !session.token_expires_at ||
        claims.expiresAt.getTime() !== session.token_expires_at.getTime() ||
        !(now.getTime() < session.token_expires_at.getTime())
      ) {
        throw inactive();
      }
      const registration = await tx.event_registrations.findFirst({
        where: {
          event_id: BigInt(claims.eventId),
          user_id: studentId,
          status: 'CONFIRMED',
        },
      });
      if (!registration) {
        throw attendanceError(
          403,
          'CONFIRMED_REGISTRATION_REQUIRED',
          'A confirmed registration is required to mark attendance',
        );
      }
      const profile = await tx.profiles.findUnique({ where: { id: studentId } });
      if (!profile) {
        throw attendanceError(
          409,
          'PROFILE_INCOMPLETE',
          'Complete your profile before marking attendance',
        );
      }
      const inserted = await tx.$executeRaw`
        INSERT INTO public.attendances (event_id, user_id, marked_by, marked_at, status)
        VALUES (${BigInt(claims.eventId)}, ${studentId}::uuid, NULL, ${now}, 'PRESENT')
        ON CONFLICT (event_id, user_id) DO NOTHING
      `;
      const attendance = await tx.attendances.findFirst({
        where: { event_id: BigInt(claims.eventId), user_id: studentId },
      });
      if (!attendance) {
        throw new Error('Attendance insert did not produce a record');
      }
      const alreadyMarked = inserted === 0;
      return {
        message: alreadyMarked
          ? 'Attendance was already marked'
          : 'Attendance marked successfully',
        attendanceId: Number(attendance.attendance_id),
        markedAt: formatLocalDateTime(attendance.marked_at),
        status: 'PRESENT',
        alreadyMarked,
      };
    });
  }

  async myAttendance(
    studentId: string,
    eventId: number,
  ): Promise<MyAttendanceResponse | null> {
    const attendance = await this.prisma.attendances.findFirst({
      where: { event_id: BigInt(eventId), user_id: studentId },
      include: { events: true },
    });
    if (!attendance) {
      return null;
    }
    return {
      attendanceId: Number(attendance.attendance_id),
      eventId: Number(attendance.event_id),
      eventTitle: attendance.events.title,
      eventDate: formatLocalDateTime(attendance.events.start_at),
      markedAt: formatLocalDateTime(attendance.marked_at),
      status: attendance.status,
    };
  }
}
