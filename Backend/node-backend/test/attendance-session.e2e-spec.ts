import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { JwtVerifier } from '../src/auth/jwt-verifier.js';
import { AttendanceTokenService } from '../src/attendance/attendance-token.service.js';
import { AttendanceSessionService } from '../src/attendance/attendance-session.service.js';
import { nowLocal } from '../src/common/datetime.js';

class FakeVerifier {
  async verify(rawJwt: string) {
    if (rawJwt === 'admin') return { userId: 'admin', roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    if (rawJwt === 'user') return { userId: 'user', roles: ['USER'], accountStatus: 'ACTIVE' };
    throw new Error('invalid');
  }
}

describe('Admin attendance sessions (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let qr: AttendanceTokenService;
  let sessions: AttendanceSessionService;
  const suffix = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  const eventIds: bigint[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(JwtVerifier)
      .useValue(new FakeVerifier())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    qr = app.get(AttendanceTokenService);
    sessions = app.get(AttendanceSessionService);
    await prisma.auth_users.create({ data: { id: adminId, email: `${adminId}@example.test` } });
    await prisma.public_users.create({
      data: { id: adminId, email: `${adminId}@example.test`, account_status: 'ACTIVE' },
    });
  });

  afterAll(async () => {
    await prisma.events.deleteMany({ where: { event_id: { in: eventIds } } });
    await prisma.public_users.deleteMany({ where: { id: adminId } });
    await prisma.auth_users.deleteMany({ where: { id: adminId } });
    await app.close();
  });

  async function makeEvent(label: string, status: string, startOffsetMs: number) {
    const base = nowLocal().getTime();
    const event = await prisma.events.create({
      data: {
        title: `Session ${label} ${suffix}`,
        venue: 'Hall',
        start_at: new Date(base + startOffsetMs),
        end_at: new Date(base + startOffsetMs + 3600_000),
        registration_deadline: new Date(base + startOffsetMs - 3600_000),
        status,
        created_by: adminId,
      },
    });
    eventIds.push(event.event_id);
    return event.event_id;
  }

  it('opens a session, returns current token, updates settings', async () => {
    const eventId = await makeEvent('Started', 'PUBLISHED', -3600_000);
    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/attendance/session/current`)
      .set('Authorization', 'Bearer admin')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('ATTENDANCE_SESSION_NOT_FOUND'));

    const opened = await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/attendance/session`)
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(opened.body.active).toBe(true);
    expect(typeof opened.body.token).toBe('string');
    const claims = qr.validate(opened.body.token);
    expect(claims.eventId).toBe(Number(eventId));
    expect(claims.sessionId).toBe(opened.body.sessionId);
    const row = await prisma.attendance_sessions.findUnique({
      where: { event_id: eventId },
    });
    expect(row?.active).toBe(true);
    const issuedAt = row?.token_issued_at?.getTime() ?? 0;
    const expiresAt = row?.token_expires_at?.getTime() ?? 0;
    expect(expiresAt - issuedAt).toBe(30_000);

    const reopened = await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/attendance/session`)
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(reopened.body.sessionId).toBe(opened.body.sessionId);
    expect(reopened.body.token).toBe(opened.body.token);

    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/attendance/session/current`)
      .set('Authorization', 'Bearer admin')
      .expect(200)
      .expect((r) => expect(r.body.sessionId).toBe(opened.body.sessionId));

    const off = await request(app.getHttpServer())
      .patch(`/api/admin/events/${eventId}/attendance/session/settings`)
      .set('Authorization', 'Bearer admin')
      .send({ active: false })
      .expect(200);
    expect(off.body.active).toBe(false);
    expect(off.body.token).toBeNull();
    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/attendance/session/current`)
      .set('Authorization', 'Bearer admin')
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('ATTENDANCE_SESSION_INACTIVE'));
    await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/attendance/session`)
      .set('Authorization', 'Bearer admin')
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('ATTENDANCE_SESSION_INACTIVE'));

    const on = await request(app.getHttpServer())
      .patch(`/api/admin/events/${eventId}/attendance/session/settings`)
      .set('Authorization', 'Bearer admin')
      .send({ active: true })
      .expect(200);
    expect(on.body.active).toBe(true);
    expect(typeof on.body.token).toBe('string');
    expect(on.body.token).not.toBe(opened.body.token);

    await request(app.getHttpServer())
      .patch(`/api/admin/events/${eventId}/attendance/session/settings`)
      .set('Authorization', 'Bearer admin')
      .send({})
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('VALIDATION_FAILED'));
  });

  it('enforces event timing and completed events', async () => {
    const future = await makeEvent('Future', 'PUBLISHED', 3600_000);
    await request(app.getHttpServer())
      .post(`/api/admin/events/${future}/attendance/session`)
      .set('Authorization', 'Bearer admin')
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_STARTED'));

    const completed = await makeEvent('Completed', 'COMPLETED', -7200_000);
    await prisma.attendance_sessions.create({
      data: {
        session_id: randomUUID(),
        event_id: completed,
        active: true,
        created_at: nowLocal(),
        updated_at: nowLocal(),
      },
    });
    await request(app.getHttpServer())
      .get(`/api/admin/events/${completed}/attendance/session/current`)
      .set('Authorization', 'Bearer admin')
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('EVENT_COMPLETED'));
    const row = await prisma.attendance_sessions.findUnique({
      where: { event_id: completed },
    });
    expect(row?.active).toBe(false);
  });

  it('rotates due tokens and deactivates completed sessions', async () => {
    const eventId = await makeEvent('Rotate', 'PUBLISHED', -3600_000);
    const sessionId = randomUUID();
    const oldTokenId = randomUUID();
    await prisma.attendance_sessions.create({
      data: {
        session_id: sessionId,
        event_id: eventId,
        active: true,
        current_token_id: oldTokenId,
        token_issued_at: new Date(nowLocal().getTime() - 20_000),
        token_expires_at: new Date(nowLocal().getTime() - 8_000),
      },
    });
    await sessions.rotateIfDue(sessionId);
    const row = await prisma.attendance_sessions.findUnique({
      where: { session_id: sessionId },
    });
    expect(row?.current_token_id).not.toBe(oldTokenId);
    expect(row?.token_expires_at!.getTime()).toBeGreaterThan(nowLocal().getTime());

    const completed = await makeEvent('RotateCompleted', 'COMPLETED', -7200_000);
    const completedSession = randomUUID();
    await prisma.attendance_sessions.create({
      data: {
        session_id: completedSession,
        event_id: completed,
        active: true,
      },
    });
    await sessions.rotateIfDue(completedSession);
    const completedRow = await prisma.attendance_sessions.findUnique({
      where: { session_id: completedSession },
    });
    expect(completedRow?.active).toBe(false);
  });

  it('enforces admin auth and validates eventId', async () => {
    const eventId = await makeEvent('Auth', 'PUBLISHED', -3600_000);
    await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/attendance/session`)
      .expect(401);
    await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/attendance/session`)
      .set('Authorization', 'Bearer user')
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/admin/events/abc/attendance/session')
      .set('Authorization', 'Bearer admin')
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
  });
});
