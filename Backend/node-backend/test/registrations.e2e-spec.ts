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
    const [kind, id] = rawJwt.split('|');
    if (kind === 'user') {
      return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    if (kind === 'admin') {
      return { userId: id, roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    if (kind === 'new') {
      return { userId: id, roles: [], accountStatus: 'UNPROVISIONED' };
    }
    throw new Error('invalid');
  }
}

describe('Event registrations (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  const hostId = randomUUID();
  const user1 = randomUUID();
  const user2 = randomUUID();
  const ids = [hostId, user1, user2];
  const eventIds: bigint[] = [];
  let openEventId: bigint;
  let pastEventId: bigint;
  let overrideEventId: bigint;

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
    const now = Date.now();
    const makeEvent = async (
      label: string,
      status: string,
      deadlineOffsetMs: number,
      capacity: number | null,
    ) => {
      const deadline = new Date(now + deadlineOffsetMs);
      const start = new Date(deadline.getTime() + 3600_000);
      const event = await prisma.events.create({
        data: {
          title: `Reg ${label} ${suffix}`,
          venue: 'Room',
          start_at: start,
          end_at: new Date(start.getTime() + 3600_000),
          registration_deadline: deadline,
          status,
          created_by: hostId,
          capacity,
        },
      });
      eventIds.push(event.event_id);
      return event.event_id;
    };
    openEventId = await makeEvent('Open', 'PUBLISHED', 86_400_000, 1);
    await makeEvent('Draft', 'DRAFT', 86_400_000, 10);
    pastEventId = await makeEvent('Past', 'PUBLISHED', -3_600_000, 10);
    // Open past its deadline because the admin kept registration open.
    const overrideStart = new Date(now + 1_800_000);
    const overrideEvent = await prisma.events.create({
      data: {
        title: `Reg Override ${suffix}`,
        venue: 'Room',
        start_at: overrideStart,
        end_at: new Date(overrideStart.getTime() + 3600_000),
        registration_deadline: new Date(now - 3_600_000),
        registration_override: true,
        status: 'PUBLISHED',
        created_by: hostId,
        capacity: 10,
      },
    });
    overrideEventId = overrideEvent.event_id;
    eventIds.push(overrideEventId);
  });

  afterAll(async () => {
    await prisma.events.deleteMany({ where: { event_id: { in: eventIds } } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  it('registers, enforces conflicts, reads and cancels registration', async () => {
    const created = await request(app.getHttpServer())
      .post(`/api/events/${openEventId}/registrations`)
      .set('Authorization', `Bearer user|${user1}`)
      .expect(201);
    expect(created.body).toMatchObject({
      eventId: Number(openEventId),
      eventTitle: `Reg Open ${suffix}`,
      status: 'CONFIRMED',
    });
    expect(typeof created.body.registrationId).toBe('number');

    await request(app.getHttpServer())
      .post(`/api/events/${openEventId}/registrations`)
      .set('Authorization', `Bearer user|${user1}`)
      .expect(409)
      .expect((r) => expect(r.body.detail).toBe('You are already registered for this event'));

    await request(app.getHttpServer())
      .post(`/api/events/${openEventId}/registrations`)
      .set('Authorization', `Bearer user|${user2}`)
      .expect(409)
      .expect((r) =>
        expect(r.body.detail).toBe('This event has reached its registration capacity'),
      );

    await request(app.getHttpServer())
      .get(`/api/events/${openEventId}/registrations/me`)
      .set('Authorization', `Bearer user|${user1}`)
      .expect(200)
      .expect((r) => expect(r.body.registrationId).toBe(created.body.registrationId));

    await request(app.getHttpServer())
      .get(`/api/events/${openEventId}/registrations/me`)
      .set('Authorization', `Bearer user|${user2}`)
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_REGISTRATION_NOT_FOUND'));

    await request(app.getHttpServer())
      .delete(`/api/events/${openEventId}/registrations/me`)
      .set('Authorization', `Bearer user|${user1}`)
      .expect(204);
    await request(app.getHttpServer())
      .get(`/api/events/${openEventId}/registrations/me`)
      .set('Authorization', `Bearer user|${user1}`)
      .expect(404);
  });

  it('keeps registration open past the deadline when the admin override is on', async () => {
    const created = await request(app.getHttpServer())
      .post(`/api/events/${overrideEventId}/registrations`)
      .set('Authorization', `Bearer user|${user2}`)
      .expect(201);
    expect(created.body.status).toBe('CONFIRMED');
  });

  it('rejects non-published, past-deadline, missing event and missing user', async () => {
    const draft = await prisma.events.findFirst({
      where: { title: `Reg Draft ${suffix}` },
    });
    await request(app.getHttpServer())
      .post(`/api/events/${draft!.event_id}/registrations`)
      .set('Authorization', `Bearer user|${user1}`)
      .expect(409)
      .expect((r) => expect(r.body.detail).toBe('This event is not open for registration'));
    await request(app.getHttpServer())
      .post(`/api/events/${pastEventId}/registrations`)
      .set('Authorization', `Bearer user|${user1}`)
      .expect(409)
      .expect((r) => expect(r.body.detail).toBe('The registration deadline has passed'));
    await request(app.getHttpServer())
      .post('/api/events/999999999/registrations')
      .set('Authorization', `Bearer user|${user1}`)
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_FOUND'));
    await request(app.getHttpServer())
      .post(`/api/events/${openEventId}/registrations`)
      .set('Authorization', `Bearer user|${randomUUID()}`)
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('USER_NOT_FOUND'));
    await request(app.getHttpServer())
      .post('/api/events/0/registrations')
      .set('Authorization', `Bearer user|${user1}`)
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('VALIDATION_FAILED'));
  });

  it('preserves the cancel-after-deadline 500 quirk', async () => {
    await prisma.event_registrations.create({
      data: { event_id: pastEventId, user_id: user1, status: 'CONFIRMED' },
    });
    await request(app.getHttpServer())
      .delete(`/api/events/${pastEventId}/registrations/me`)
      .set('Authorization', `Bearer user|${user1}`)
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
  });

  it('enforces authentication and accepts ADMIN', async () => {
    await request(app.getHttpServer())
      .get(`/api/events/${openEventId}/registrations/me`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/api/events/${openEventId}/registrations/me`)
      .set('Authorization', `Bearer new|${user1}`)
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/events/${openEventId}/registrations`)
      .set('Authorization', `Bearer admin|${user1}`)
      .expect(201);
  });
});
