import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { JwtVerifier } from '../src/auth/jwt-verifier.js';
import { AttendanceTokenService } from '../src/attendance/attendance-token.service.js';
import { nowLocal } from '../src/common/datetime.js';

class FakeVerifier {
  async verify(rawJwt: string) {
    const [kind, id] = rawJwt.split('|');
    if (kind === 'user') return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    if (kind === 'admin') return { userId: id, roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    throw new Error('invalid');
  }
}

describe('Attendance user endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let qr: AttendanceTokenService;
  const suffix = randomUUID().slice(0, 8);
  const hostId = randomUUID();
  const student = randomUUID();
  const noProfile = randomUUID();
  const unregistered = randomUUID();
  const ids = [hostId, student, noProfile, unregistered];
  const eventIds: bigint[] = [];
  let startedEvent: bigint;
  let sessionId: string;
  let jti: string;
  let tokenValue: string;
  let courseId: bigint;
  let deptId: bigint;
  let yearId: bigint;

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

    const course = await prisma.courses.create({ data: { name: `AT Course ${suffix}` } });
    courseId = course.course_id;
    const dept = await prisma.departments.create({ data: { name: `AT Dept ${suffix}`, course_id: courseId } });
    deptId = dept.department_id;
    const year = await prisma.academic_years.create({
      data: { name: `AT Year ${suffix}`, sort_order: -Math.floor(Math.random() * 1000000) - 6 },
    });
    yearId = year.academic_year_id;

    for (const id of ids) {
      await prisma.auth_users.create({ data: { id, email: `${id}@example.test` } });
      await prisma.public_users.create({
        data: { id, email: `${id}@example.test`, account_status: 'ACTIVE' },
      });
    }
    await prisma.profiles.create({
      data: {
        id: student,
        full_name: 'Attendance Student',
        enrollment_number: `AT-${suffix}`,
        phone_number: '+919876543210',
        course_id: courseId,
        department_id: deptId,
        academic_year_id: yearId,
      },
    });
    await prisma.profiles.create({
      data: {
        id: unregistered,
        full_name: 'Unregistered Student',
        enrollment_number: `AT-U-${suffix}`,
        phone_number: '+919876543210',
        course_id: courseId,
        department_id: deptId,
        academic_year_id: yearId,
      },
    });

    const nowWall = nowLocal();
    const start = new Date(nowWall.getTime() - 3600_000);
    const event = await prisma.events.create({
      data: {
        title: `Attendance Event ${suffix}`,
        venue: 'Hall',
        start_at: start,
        end_at: new Date(nowWall.getTime() + 3600_000),
        registration_deadline: start,
        status: 'PUBLISHED',
        created_by: hostId,
      },
    });
    startedEvent = event.event_id;
    eventIds.push(startedEvent);

    const issued = new Date(Math.floor(nowWall.getTime() / 1000) * 1000);
    const expires = new Date(issued.getTime() + 12_000);
    sessionId = randomUUID();
    jti = randomUUID();
    await prisma.attendance_sessions.create({
      data: {
        session_id: sessionId,
        event_id: startedEvent,
        active: true,
        current_token_id: jti,
        token_issued_at: issued,
        token_expires_at: expires,
        created_at: issued,
        updated_at: issued,
      },
    });
    tokenValue = qr.sign(Number(startedEvent), sessionId, jti, issued, expires);
    await prisma.event_registrations.createMany({
      data: [student, noProfile].map((userId) => ({
        event_id: startedEvent,
        user_id: userId,
        status: 'CONFIRMED',
      })),
    });
  });

  afterAll(async () => {
    await prisma.attendances.deleteMany({ where: { event_id: { in: eventIds } } });
    await prisma.attendance_sessions.deleteMany({ where: { event_id: { in: eventIds } } });
    await prisma.events.deleteMany({ where: { event_id: { in: eventIds } } });
    await prisma.profiles.deleteMany({ where: { id: { in: ids } } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: deptId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  it('marks attendance, is idempotent, and returns my attendance', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${student}`)
      .send({ token: tokenValue })
      .expect(200);
    expect(res.body).toMatchObject({
      message: 'Attendance marked successfully',
      status: 'PRESENT',
      alreadyMarked: false,
    });
    const again = await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${student}`)
      .send({ token: tokenValue })
      .expect(200);
    expect(again.body).toMatchObject({
      message: 'Attendance was already marked',
      alreadyMarked: true,
      attendanceId: res.body.attendanceId,
    });

    const mine = await request(app.getHttpServer())
      .get(`/api/attendance/me/${startedEvent}`)
      .set('Authorization', `Bearer user|${student}`)
      .expect(200);
    expect(mine.body).toMatchObject({
      attendanceId: res.body.attendanceId,
      eventId: Number(startedEvent),
      eventTitle: `Attendance Event ${suffix}`,
      status: 'PRESENT',
    });
    const missing = await request(app.getHttpServer())
      .get('/api/attendance/me/999999999')
      .set('Authorization', `Bearer user|${student}`)
      .expect(200);
    expect(missing.text).toBe('');
  });

  it('returns token and business rule errors', async () => {
    const inactiveToken = qr.sign(
      Number(startedEvent),
      sessionId,
      randomUUID(),
      nowLocal(),
      new Date(nowLocal().getTime() + 12_000),
    );
    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${student}`)
      .send({ token: inactiveToken })
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('ATTENDANCE_SESSION_INACTIVE'));
    const expired = qr.sign(
      Number(startedEvent),
      sessionId,
      jti,
      new Date(nowLocal().getTime() - 30_000),
      new Date(nowLocal().getTime() - 18_000),
    );
    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${student}`)
      .send({ token: expired })
      .expect(410)
      .expect((r) => expect(r.body.code).toBe('ATTENDANCE_QR_EXPIRED'));
    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${student}`)
      .send({ token: 'bad' })
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('INVALID_ATTENDANCE_QR'));
    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${student}`)
      .send({ token: '' })
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('VALIDATION_FAILED'));

    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${noProfile}`)
      .send({ token: tokenValue })
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('PROFILE_INCOMPLETE'));
    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${unregistered}`)
      .send({ token: tokenValue })
      .expect(200)
      .expect((r) => expect(r.body.status).toBe('PRESENT'));
  });

  it('rejects future/completed events and enforces USER auth', async () => {
    const future = await prisma.events.create({
      data: {
        title: `Future Attendance ${suffix}`,
        venue: 'Hall',
        start_at: new Date(nowLocal().getTime() + 3600_000),
        end_at: new Date(nowLocal().getTime() + 7200_000),
        registration_deadline: new Date(nowLocal().getTime() + 1800_000),
        status: 'PUBLISHED',
        created_by: hostId,
      },
    });
    eventIds.push(future.event_id);
    const futureToken = qr.sign(
      Number(future.event_id),
      randomUUID(),
      randomUUID(),
      nowLocal(),
      new Date(nowLocal().getTime() + 12_000),
    );
    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${student}`)
      .send({ token: futureToken })
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_STARTED'));

    const base = nowLocal().getTime();
    const completed = await prisma.events.create({
      data: {
        title: `Completed Attendance ${suffix}`,
        venue: 'Hall',
        start_at: new Date(base - 7200_000),
        end_at: new Date(base - 3600_000),
        registration_deadline: new Date(base - 7300_000),
        status: 'COMPLETED',
        created_by: hostId,
      },
    });
    eventIds.push(completed.event_id);
    const completedToken = qr.sign(
      Number(completed.event_id),
      randomUUID(),
      randomUUID(),
      nowLocal(),
      new Date(nowLocal().getTime() + 12_000),
    );
    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer user|${student}`)
      .send({ token: completedToken })
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('EVENT_COMPLETED'));

    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .send({ token: tokenValue })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/attendance/scan')
      .set('Authorization', 'Bearer admin|x')
      .send({ token: tokenValue })
      .expect(403);
  });
});
