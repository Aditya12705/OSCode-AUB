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

describe('Admin event registrations (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  const userId = randomUUID();
  const userId2 = randomUUID();
  const ids = [adminId, userId, userId2];
  let eventId: bigint;
  let reg1: bigint;
  let reg2: bigint;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(JwtVerifier)
      .useValue(new FakeVerifier())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    for (const id of ids) {
      await prisma.auth_users.create({ data: { id, email: `${id}@example.test` } });
      await prisma.public_users.create({
        data: { id, email: `${id}@example.test`, account_status: 'ACTIVE' },
      });
    }
    const event = await prisma.events.create({
      data: {
        title: `Admin Reg Event ${suffix}`,
        venue: 'Reg Hall',
        start_at: new Date('2030-02-01T10:00:00Z'),
        end_at: new Date('2030-02-01T12:00:00Z'),
        registration_deadline: new Date('2030-02-01T09:00:00Z'),
        status: 'PUBLISHED',
        created_by: adminId,
      },
    });
    eventId = event.event_id;
    const r1 = await prisma.event_registrations.create({
      data: { event_id: eventId, user_id: userId, status: 'CONFIRMED' },
    });
    reg1 = r1.registration_id;
    const r2 = await prisma.event_registrations.create({
      data: { event_id: eventId, user_id: userId2, status: 'CONFIRMED' },
    });
    reg2 = r2.registration_id;
  });

  afterAll(async () => {
    await prisma.events.deleteMany({ where: { event_id: eventId } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  it('lists registrations for an event and globally with filters', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/registrations?page=0&size=10&sortBy=registrationId&sortOrder=ASC`)
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(res.body.content.map((r: { registrationId: number }) => r.registrationId)).toEqual([
      Number(reg1),
      Number(reg2),
    ]);
    expect(res.body.content[0]).toMatchObject({
      eventId: Number(eventId),
      eventTitle: `Admin Reg Event ${suffix}`,
      eventVenue: 'Reg Hall',
      userId,
      userEmail: `${userId}@example.test`,
      status: 'CONFIRMED',
    });

    const global = await request(app.getHttpServer())
      .get(`/api/admin/registrations?eventId=${eventId}&status=CONFIRMED&sortBy=registeredAt&sortOrder=DESC`)
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(global.body.content).toHaveLength(2);

    await request(app.getHttpServer())
      .get(`/api/admin/events/999999999/registrations`)
      .set('Authorization', 'Bearer admin')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_FOUND'));
    await request(app.getHttpServer())
      .get('/api/admin/registrations?status=BAD')
      .set('Authorization', 'Bearer admin')
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('INVALID_EVENT_QUERY'));
    for (const q of ['page=-1', 'size=0', 'sortBy=bad', 'sortOrder=bad']) {
      await request(app.getHttpServer())
        .get(`/api/admin/events/${eventId}/registrations?${q}`)
        .set('Authorization', 'Bearer admin')
        .expect(400);
    }
    await request(app.getHttpServer())
      .get('/api/admin/registrations?eventId=0')
      .set('Authorization', 'Bearer admin')
      .expect(400);
  });

  it('gets and deletes a registration', async () => {
    await request(app.getHttpServer())
      .get(`/api/admin/registrations/${reg1}`)
      .set('Authorization', 'Bearer admin')
      .expect(200)
      .expect((r) => expect(r.body.registrationId).toBe(Number(reg1)));
    await request(app.getHttpServer())
      .get('/api/admin/registrations/999999999')
      .set('Authorization', 'Bearer admin')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_REGISTRATION_NOT_FOUND'));
    await request(app.getHttpServer())
      .delete(`/api/admin/registrations/${reg1}`)
      .set('Authorization', 'Bearer admin')
      .expect(204);
    await request(app.getHttpServer())
      .get(`/api/admin/registrations/${reg1}`)
      .set('Authorization', 'Bearer admin')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/admin/registrations/abc')
      .set('Authorization', 'Bearer admin')
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
  });

  it('enforces ADMIN', async () => {
    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/registrations`)
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/admin/registrations')
      .set('Authorization', 'Bearer user')
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/api/admin/registrations/${reg2}`)
      .set('Authorization', 'Bearer user')
      .expect(403);
  });
});
