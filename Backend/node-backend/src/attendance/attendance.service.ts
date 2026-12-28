import { createHash, randomBytes } from 'node:crypto';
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

  async claim(code: string) {
    const invalid = () => attendanceError(410, 'QR_EXPIRED', 'Scan the latest QR on the screen.');
    if (!/^[A-Za-z0-9_-]{22}$/.test(code)) throw invalid();
    const raw = Buffer.from(code, 'base64url');
    if (raw.toString('base64url') !== code) throw invalid();
    const id = raw.toString('hex');
    const token = randomBytes(32).toString('base64url');
    const digest = createHash('sha256').update(token).digest('hex');
    const rows = await this.prisma.$queryRaw<{ event_id: bigint }[]>`
      WITH live AS (
        SELECT s.session_id, e.event_id
        FROM public.attendance_sessions s JOIN public.events e USING(event_id)
        WHERE s.current_token_id = ${id}::uuid AND s.active AND e.walk_in AND e.status='PUBLISHED'
          AND (now() AT TIME ZONE 'Asia/Kolkata') >= e.start_at
          AND (now() AT TIME ZONE 'Asia/Kolkata') < least(e.end_at,s.token_expires_at)
          AND s.token_expires_at IS NOT NULL FOR SHARE OF s
      ), issued AS (
        INSERT INTO public.attendance_passes(digest, session_id, expires_at)
        SELECT ${digest}, session_id, now()+interval '10 minutes' FROM live RETURNING session_id
      ) SELECT event_id FROM issued JOIN live USING(session_id)
    `;
    if (!rows.length) throw invalid();
    return { token, eventId: Number(rows[0].event_id) };
  }

  async redeem(studentId: string, token: string) {
    const digest = createHash('sha256').update(token).digest('hex');
    const rows = await this.prisma.$queryRaw<{ event_id: bigint; title: string; inserted: boolean }[]>`
      WITH eligible AS (
        SELECT e.event_id, e.title, s.session_id
        FROM public.attendance_passes p JOIN public.attendance_sessions s USING(session_id)
        JOIN public.events e USING(event_id)
        JOIN public.profiles f ON f.id=${studentId}::uuid
        WHERE p.digest=${digest} AND p.expires_at>now() AND s.active
          AND e.walk_in AND e.status='PUBLISHED' AND e.start_at <= (now() AT TIME ZONE 'Asia/Kolkata')
          AND (now() AT TIME ZONE 'Asia/Kolkata') < e.end_at
          AND btrim(f.full_name)<>'' AND btrim(f.enrollment_number)<>'' AND btrim(f.phone_number)<>''
          AND f.course_id IS NOT NULL AND f.department_id IS NOT NULL AND f.academic_year_id IS NOT NULL
        FOR SHARE OF s,e
      ), redeemed AS (
        UPDATE public.attendance_passes p SET redeemed_by=${studentId}::uuid FROM eligible e
        WHERE p.digest=${digest} AND p.session_id=e.session_id
          AND (p.redeemed_by IS NULL OR p.redeemed_by=${studentId}::uuid)
        RETURNING e.event_id, e.title
      ), marked AS (
        INSERT INTO public.attendances(event_id,user_id,marked_at,status)
        SELECT event_id,${studentId}::uuid,now() AT TIME ZONE 'Asia/Kolkata','PRESENT' FROM redeemed
        ON CONFLICT(event_id,user_id) DO NOTHING RETURNING event_id
      ) SELECT event_id,title,EXISTS(SELECT 1 FROM marked) AS inserted FROM redeemed
    `;
    if (!rows.length) throw attendanceError(410, 'PASS_INACTIVE', 'Check your profile and scan the current QR again.');
    return { eventId: Number(rows[0].event_id), title: rows[0].title, alreadyMarked: !rows[0].inserted };
  }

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
      if (event.status === 'COMPLETED' || (event.walk_in && event.end_at <= now)) {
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
      if (!event.walk_in && !registration) {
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
