import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { JwtVerifier } from '../src/auth/jwt-verifier.js';

class FakeVerifier {
  async verify(rawJwt: string) {
    if (rawJwt === 'admin') return { userId: 'admin', roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    if (rawJwt === 'user') return { userId: 'user', roles: ['USER'], accountStatus: 'ACTIVE' };
    throw new Error('invalid');
  }
}

describe('GET /api/admin/metrics (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  const activeId = randomUUID();
  const disabledId = randomUUID();
  const creatorId = randomUUID();
  const authIds = [activeId, disabledId, creatorId];
  let eventId: bigint;
  let registrationId: bigint;
  let attendanceId: bigint;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(JwtVerifier)
      .useValue(new FakeVerifier())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    for (const id of authIds) {
      await prisma.auth_users.create({ data: { id, email: `${id}@metrics.test` } });
      await prisma.public_users.create({
        data: { id, email: `${id}@metrics.test`, account_status: id === disabledId ? 'DISABLED' : 'ACTIVE' },
      });
    }
  });

  afterAll(async () => {
    await prisma.attendances.deleteMany({ where: { attendance_id: attendanceId } });
    await prisma.event_registrations.deleteMany({ where: { registration_id: registrationId } });
    await prisma.events.deleteMany({ where: { event_id: eventId } });
    await prisma.public_users.deleteMany({ where: { id: { in: authIds } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: authIds } } });
    await app.close();
  });

  it('requires an ADMIN token', async () => {
    await request(app.getHttpServer()).get('/api/admin/metrics').expect(401);
    await request(app.getHttpServer())
      .get('/api/admin/metrics')
      .set('Authorization', 'Bearer user')
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN'));
  });

  it('returns the correct counts', async () => {
    const before = await request(app.getHttpServer())
      .get('/api/admin/metrics')
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(before.body).toEqual({
      events: expect.any(Number),
      members: expect.any(Number),
      registrations: expect.any(Number),
      checkIns: expect.any(Number),
    });

    const event = await prisma.events.create({
      data: {
        title: `Metrics Event ${suffix}`,
        venue: 'Hall',
        start_at: new Date('2030-01-01T10:00:00Z'),
        end_at: new Date('2030-01-01T12:00:00Z'),
        registration_deadline: new Date('2030-01-01T09:00:00Z'),
        status: 'PUBLISHED',
        created_by: creatorId,
      },
    });
    eventId = event.event_id;
    const registration = await prisma.event_registrations.create({
      data: { event_id: eventId, user_id: activeId, status: 'CONFIRMED' },
    });
    registrationId = registration.registration_id;
    const attendance = await prisma.attendances.create({
      data: { event_id: eventId, user_id: activeId, status: 'PRESENT' },
    });
    attendanceId = attendance.attendance_id;

    const after = await request(app.getHttpServer())
      .get('/api/admin/metrics')
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(after.body).toEqual({
      events: before.body.events + 1,
      members: before.body.members,
      registrations: before.body.registrations + 1,
      checkIns: before.body.checkIns + 1,
    });
  });
});
