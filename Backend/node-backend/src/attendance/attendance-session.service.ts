import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { AttendanceTokenService } from './attendance-token.service.js';
import { formatLocalDateTime, nowLocal } from '../common/datetime.js';
import {
  AppException,
  attendanceError,
  eventNotFound,
} from '../common/exceptions.js';
import { AttendanceSessionSettingsDto } from './attendance-session.dto.js';

export const TOKEN_VALIDITY_SECONDS = 12;

export interface AttendanceSessionResponse {
  sessionId: string;
  eventId: number;
  active: boolean;
  code: string | null;
  token: string | null;
  tokenIssuedAt: string | null;
  tokenExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

type Tx = Parameters<Parameters<PrismaService['$transaction']>[0]>[0];

@Injectable()
export class AttendanceSessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly qr: AttendanceTokenService,
  ) {}

  async openOrGet(eventId: number): Promise<AttendanceSessionResponse> {
    const outcome = await this.prisma.$transaction(async (tx) => {
      const event = await this.lockEvent(tx, eventId);
      if (event instanceof AppException) return event;
      const error = await this.ensureEventCanHaveSession(tx, event);
      if (error) return error;
      const now = nowLocal();
      await tx.$executeRaw`
        INSERT INTO public.attendance_sessions
          (session_id, event_id, active, created_at, updated_at)
        VALUES (${randomUUID()}::uuid, ${BigInt(eventId)}, TRUE, ${now}, ${now})
        ON CONFLICT (event_id) DO NOTHING
      `;
      const session = await this.lockSession(tx, eventId);
      if (session instanceof AppException) return session;
      if (!session.active) {
        return attendanceError(
          409,
          'ATTENDANCE_SESSION_INACTIVE',
          'Attendance session has been ended by an admin',
        );
      }
      const rotated = await this.rotateIfExpired(tx, session, now, event.walk_in);
      return this.toResponse(rotated, eventId, event.walk_in);
    });
    if (outcome instanceof AppException) throw outcome;
    return outcome;
  }

  async current(eventId: number): Promise<AttendanceSessionResponse> {
    const outcome = await this.prisma.$transaction(async (tx) => {
      const event = await this.lockEvent(tx, eventId);
      if (event instanceof AppException) return event;
      const error = await this.ensureEventCanHaveSession(tx, event);
      if (error) return error;
      const session = await this.lockSession(tx, eventId);
      if (session instanceof AppException) return session;
      if (!session.active) {
        return attendanceError(
          409,
          'ATTENDANCE_SESSION_INACTIVE',
          'Attendance session has been ended by an admin',
        );
      }
      const rotated = await this.rotateIfExpired(tx, session, nowLocal(), event.walk_in);
      return this.toResponse(rotated, eventId, event.walk_in);
    });
    if (outcome instanceof AppException) throw outcome;
    return outcome;
  }

  async updateSettings(
    eventId: number,
    request: AttendanceSessionSettingsDto,
  ): Promise<AttendanceSessionResponse> {
    const outcome = await this.prisma.$transaction(async (tx) => {
      const event = await this.lockEvent(tx, eventId);
      if (event instanceof AppException) return event;
      const session = await this.lockSession(tx, eventId);
      if (session instanceof AppException) return session;
      const now = nowLocal();
      if (request.active) {
        const error = await this.ensureEventCanHaveSession(tx, event);
        if (error) return error;
        const wasInactive = !session.active;
        if (wasInactive) {
          const issuedAt = new Date(
            Math.floor(now.getTime() / 1000) * 1000,
          );
          const expiresAt = new Date(
            issuedAt.getTime() + (event.walk_in ? 30 : TOKEN_VALIDITY_SECONDS) * 1000,
          );
          const updated = await tx.attendance_sessions.update({
            where: { event_id: BigInt(eventId) },
            data: {
              active: true,
              current_token_id: randomUUID(),
              token_issued_at: issuedAt,
              token_expires_at: expiresAt,
              updated_at: now,
            },
          });
          return this.toResponse(updated, eventId, event.walk_in);
        }
        const updated = await tx.attendance_sessions.update({
          where: { event_id: BigInt(eventId) },
          data: { active: true, updated_at: now },
        });
        const rotated = await this.rotateIfExpired(tx, updated, now, event.walk_in);
        return this.toResponse(rotated, eventId, event.walk_in);
      }
      const updated = await tx.attendance_sessions.update({
        where: { event_id: BigInt(eventId) },
        data: { active: false, updated_at: now },
      });
      await tx.$executeRaw`DELETE FROM public.attendance_passes WHERE session_id = ${session.session_id}::uuid OR expires_at <= now()`;
      return this.toResponse(updated, eventId, event.walk_in);
    });
    if (outcome instanceof AppException) throw outcome;
    return outcome;
  }

  async rotateIfDue(sessionKey: string): Promise<void> {
    const candidate = await this.prisma.attendance_sessions.findUnique({
      where: { session_id: sessionKey },
    });
    if (!candidate) {
      return;
    }
    const eventId = candidate.event_id;
    const event = await this.prisma.events.findUnique({
      where: { event_id: eventId },
    });
    if (!event) {
      return;
    }
    await this.prisma.$transaction(async (tx) => {
      const session = await this.lockSession(tx, Number(eventId));
      if (session instanceof AppException) return;
      if (!session.active) return;
      const now = nowLocal();
      if (event.status === 'COMPLETED' || (event.walk_in && event.end_at <= now)) {
        await tx.attendance_sessions.update({
          where: { session_id: session.session_id },
          data: { active: false, updated_at: now },
        });
        return;
      }
      if (event.start_at.getTime() > now.getTime()) {
        return;
      }
      await this.rotateIfExpired(tx, session, now, event.walk_in);
    });
  }

  async deactivateIfCompleted(eventId: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const session = await this.lockSession(tx, eventId);
      if (session instanceof AppException) return;
      await tx.attendance_sessions.update({
        where: { session_id: session.session_id },
        data: { active: false, updated_at: nowLocal() },
      });
    });
  }

  async findDueActiveSessionIds(now: Date): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ session_id: string }[]>`
      SELECT s.session_id
      FROM public.attendance_sessions s
      JOIN public.events e ON e.event_id = s.event_id
      WHERE s.active = TRUE
        AND (e.status = 'COMPLETED'
             OR (e.start_at <= ${now}
                 AND (s.token_expires_at IS NULL OR s.token_expires_at <= ${now})))
      ORDER BY s.token_expires_at NULLS FIRST
    `;
    return rows.map((row) => row.session_id);
  }

  private async lockEvent(tx: Tx, eventId: number) {
    await tx.$queryRaw`SELECT event_id FROM public.events WHERE event_id = ${BigInt(eventId)} FOR UPDATE`;
    const event = await tx.events.findUnique({
      where: { event_id: BigInt(eventId) },
    });
    if (!event) {
      return eventNotFound(eventId);
    }
    return event;
  }

  private async lockSession(tx: Tx, eventId: number) {
    await tx.$queryRaw`SELECT session_id FROM public.attendance_sessions WHERE event_id = ${BigInt(eventId)} FOR UPDATE`;
    const session = await tx.attendance_sessions.findUnique({
      where: { event_id: BigInt(eventId) },
    });
    if (!session) {
      return attendanceError(
        404,
        'ATTENDANCE_SESSION_NOT_FOUND',
        'Attendance session does not exist for this event',
      );
    }
    return session;
  }

  private async ensureEventCanHaveSession(
    tx: Tx,
    event: { status: string; start_at: Date; end_at: Date; walk_in: boolean; event_id: bigint },
  ): Promise<AppException | null> {
    const now = nowLocal();
    if (event.status === 'COMPLETED' || (event.walk_in && event.end_at <= now)) {
      await tx.attendance_sessions.updateMany({
        where: { event_id: event.event_id },
        data: { active: false, updated_at: now },
      });
      return attendanceError(
        409,
        'EVENT_COMPLETED',
        'Attendance is unavailable for a completed event',
      );
    }
    if (event.status !== 'PUBLISHED') {
      return attendanceError(409, 'EVENT_NOT_PUBLISHED', 'Attendance requires a published event');
    }
    if (event.start_at.getTime() > now.getTime()) {
      return attendanceError(
        409,
        'EVENT_NOT_STARTED',
        'Attendance session cannot start before the event starts',
      );
    }
    return null;
  }

  private async rotateIfExpired(
    tx: Tx,
    session: {
      event_id: bigint;
      current_token_id: string | null;
      token_expires_at: Date | null;
    },
    now: Date,
    walkIn: boolean,
  ) {
    if (
      session.current_token_id === null ||
      session.token_expires_at === null ||
      !(now.getTime() < session.token_expires_at.getTime())
    ) {
      const issuedAt = new Date(Math.floor(now.getTime() / 1000) * 1000);
      const expiresAt = new Date(
        issuedAt.getTime() + (walkIn ? 30 : TOKEN_VALIDITY_SECONDS) * 1000,
      );
      return tx.attendance_sessions.update({
        where: { event_id: session.event_id },
        data: {
          current_token_id: randomUUID(),
          token_issued_at: issuedAt,
          token_expires_at: expiresAt,
          updated_at: now,
        },
      });
    }
    return tx.attendance_sessions.findUniqueOrThrow({
      where: { event_id: session.event_id },
    });
  }

  private toResponse(
    session: {
      session_id: string;
      active: boolean;
      current_token_id: string | null;
      token_issued_at: Date | null;
      token_expires_at: Date | null;
      created_at: Date;
      updated_at: Date;
    },
    eventId: number,
    walkIn: boolean,
  ): AttendanceSessionResponse {
    const token =
      session.active &&
      session.current_token_id !== null &&
      session.token_issued_at !== null &&
      session.token_expires_at !== null
        ? this.qr.sign(
            eventId,
            session.session_id,
            session.current_token_id,
            session.token_issued_at,
            session.token_expires_at,
          )
        : null;
    return {
      sessionId: session.session_id,
      eventId,
      active: session.active,
      code: walkIn && session.active && session.current_token_id ? Buffer.from(session.current_token_id.replaceAll("-", ""), "hex").toString("base64url") : null,
      token,
      tokenIssuedAt: formatLocalDateTime(session.token_issued_at),
      tokenExpiresAt: formatLocalDateTime(session.token_expires_at),
      createdAt: formatLocalDateTime(session.created_at),
      updatedAt: formatLocalDateTime(session.updated_at),
    };
  }
}
