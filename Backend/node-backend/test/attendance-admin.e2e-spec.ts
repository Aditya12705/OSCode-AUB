import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { JwtVerifier } from '../src/auth/jwt-verifier.js';
import { nowLocal } from '../src/common/datetime.js';

class FakeVerifier {
  async verify(rawJwt: string) {
    const [kind, id] = rawJwt.split('|');
    if (kind === 'admin') return { userId: id, roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    if (kind === 'user') return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    throw new Error('invalid');
  }
}

describe('Admin attendance list/summary/manual/delete (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  const student1 = randomUUID();
  const student2 = randomUUID();
  const noProfile = randomUUID();
  const unregistered = randomUUID();
  const ids = [adminId, student1, student2, noProfile, unregistered];
  const eventIds: bigint[] = [];
  let startedEvent: bigint;
  let attendanceId: bigint;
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

    const course = await prisma.courses.create({ data: { name: `AA Course ${suffix}` } });
    courseId = course.course_id;
    const dept = await prisma.departments.create({ data: { name: `AA Dept ${suffix}`, course_id: courseId } });
    deptId = dept.department_id;
    const year = await prisma.academic_years.create({
      data: { name: `AA Year ${suffix}`, sort_order: -Math.floor(Math.random() * 1000000) - 7 },
    });
    yearId = year.academic_year_id;
    for (const id of ids) {
      await prisma.auth_users.create({ data: { id, email: `${id}@example.test` } });
      await prisma.public_users.create({
        data: { id, email: `${id}@example.test`, account_status: 'ACTIVE' },
      });
    }
    for (const [id, name, enr] of [
      [student1, 'Attend One', `AA1-${suffix}`],
      [student2, 'Attend Two', `AA2-${suffix}`],
      [unregistered, 'Walk-in Student', `AA3-${suffix}`],
    ] as const) {
      await prisma.profiles.create({
        data: {
          id,
          full_name: name,
          enrollment_number: enr,
          phone_number: '+919876543210',
          course_id: courseId,
          department_id: deptId,
          academic_year_id: yearId,
        },
      });
    }
    const base = nowLocal().getTime();
    const started = await prisma.events.create({
      data: {
        title: `Admin Attendance ${suffix}`,
        venue: 'Hall',
        start_at: new Date(base - 3600_000),
        end_at: new Date(base + 3600_000),
        registration_deadline: new Date(base - 3600_000),
        status: 'PUBLISHED',
        created_by: adminId,
      },
    });
    startedEvent = started.event_id;
    eventIds.push(startedEvent);
    for (const id of [student1, student2, noProfile]) {
      await prisma.event_registrations.create({
        data: { event_id: startedEvent, user_id: id, status: 'CONFIRMED' },
      });
    }
    const attendance = await prisma.attendances.create({
      data: {
        event_id: startedEvent,
        user_id: student1,
        marked_by: adminId,
        marked_at: nowLocal(),
        status: 'PRESENT',
      },
    });
    attendanceId = attendance.attendance_id;
  });

  afterAll(async () => {
    await prisma.attendances.deleteMany({ where: { event_id: { in: eventIds } } });
    await prisma.events.deleteMany({ where: { event_id: { in: eventIds } } });
    await prisma.profiles.deleteMany({ where: { id: { in: ids } } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: deptId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  it('lists attendance with search and summary', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/events/${startedEvent}/attendance`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);
    expect(res.body.content[0]).toMatchObject({
      attendanceId: Number(attendanceId),
      userId: student1,
      studentName: 'Attend One',
      email: `${student1}@example.test`,
      enrollmentNumber: `AA1-${suffix}`,
      status: 'PRESENT',
    });
    const search = await request(app.getHttpServer())
      .get(`/api/admin/events/${startedEvent}/attendance?search=Attend One`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);
    expect(search.body.content).toHaveLength(1);
    const searchEnr = await request(app.getHttpServer())
      .get(`/api/admin/events/${startedEvent}/attendance?search=${encodeURIComponent(`AA1-${suffix}`)}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);
    expect(searchEnr.body.content).toHaveLength(1);

    const summary = await request(app.getHttpServer())
      .get(`/api/admin/events/${startedEvent}/attendance/summary`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);
    expect(summary.body).toEqual({
      totalConfirmedRegistrations: 3,
      totalPresent: 1,
      totalNotPresent: 2,
    });

    await request(app.getHttpServer())
      .get(`/api/admin/events/999999999/attendance`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_FOUND'));
    await request(app.getHttpServer())
      .get(`/api/admin/events/${startedEvent}/attendance?search=${'a'.repeat(101)}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('INVALID_ATTENDANCE_QUERY'));
    for (const q of ['page=-1', 'size=0']) {
      await request(app.getHttpServer())
        .get(`/api/admin/events/${startedEvent}/attendance?${q}`)
        .set('Authorization', `Bearer admin|${adminId}`)
        .expect(400);
    }
  });

  it('marks attendance manually and enforces rules', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/admin/events/${startedEvent}/attendance/${student2}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);
    expect(res.body).toMatchObject({
      message: 'Attendance marked manually',
      status: 'PRESENT',
      alreadyMarked: false,
    });
    const row = await prisma.attendances.findFirst({
      where: { event_id: startedEvent, user_id: student2 },
    });
    expect(row?.marked_by).toBe(adminId);

    await request(app.getHttpServer())
      .post(`/api/admin/events/${startedEvent}/attendance/${student2}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('EVENT_REGISTRATION_CONFLICT'));
    await request(app.getHttpServer())
      .post(`/api/admin/events/${startedEvent}/attendance/${noProfile}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('PROFILE_NOT_FOUND'));
    await request(app.getHttpServer())
      .post(`/api/admin/events/${startedEvent}/attendance/${unregistered}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200)
      .expect((r) => expect(r.body.status).toBe('PRESENT'));
    await request(app.getHttpServer())
      .post(`/api/admin/events/${startedEvent}/attendance/not-a-uuid`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));

    const base = nowLocal().getTime();
    for (const [status, startOffset, code] of [
      ['PUBLISHED', 3600_000, 'EVENT_NOT_STARTED'],
      ['COMPLETED', -7200_000, 'EVENT_COMPLETED'],
    ] as const) {
      const event = await prisma.events.create({
        data: {
          title: `Admin Attendance ${status} ${suffix}`,
          venue: 'Hall',
          start_at: new Date(base + startOffset),
          end_at: new Date(base + startOffset + 3600_000),
          registration_deadline: new Date(base + startOffset - 3600_000),
          status,
          created_by: adminId,
        },
      });
      eventIds.push(event.event_id);
      await request(app.getHttpServer())
        .post(`/api/admin/events/${event.event_id}/attendance/${student1}`)
        .set('Authorization', `Bearer admin|${adminId}`)
        .expect(409)
        .expect((r) => expect(r.body.code).toBe(code));
    }
  });

  it('deletes attendance records and enforces ADMIN', async () => {
    await request(app.getHttpServer())
      .delete(`/api/admin/events/${startedEvent}/attendance/${attendanceId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(204);
    await request(app.getHttpServer())
      .delete(`/api/admin/events/${startedEvent}/attendance/${attendanceId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('ATTENDANCE_NOT_FOUND'));
    await request(app.getHttpServer())
      .delete(`/api/admin/events/999999999/attendance/${attendanceId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_FOUND'));
    await request(app.getHttpServer())
      .delete(`/api/admin/events/${startedEvent}/attendance/abc`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(500);

    await request(app.getHttpServer())
      .get(`/api/admin/events/${startedEvent}/attendance`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/api/admin/events/${startedEvent}/attendance`)
      .set('Authorization', `Bearer user|${student1}`)
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/admin/events/${startedEvent}/attendance/${student1}`)
      .set('Authorization', `Bearer user|${student1}`)
      .expect(403);
  });
});
