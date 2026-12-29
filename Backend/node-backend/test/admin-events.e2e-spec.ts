import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { JwtVerifier } from '../src/auth/jwt-verifier.js';
import {
  buildObjectKey,
  buildPublicUrl,
  ImageFile,
  StorageService,
  validateImageFile,
} from '../src/storage/storage.service.js';

class FakeVerifier {
  async verify(rawJwt: string) {
    const [kind, id] = rawJwt.split('|');
    if (kind === 'admin') {
      return { userId: id, roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    if (kind === 'user') {
      return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    throw new Error('invalid');
  }
}

class FakeStorage {
  deleted: string[] = [];
  async uploadEventBanner(eventId: number, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(`events/${eventId}/banners`, extension, 'banner');
    return { imageKey: key, imageUrl: buildPublicUrl('https://storage.test', 'bucket', key) };
  }
  async deleteEventBanner(key: string) {
    this.deleted.push(key);
  }
  async uploadEventSpeakerImage(eventId: number, speakerId: number, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(`events/${eventId}/speakers/${speakerId}`, extension, 'speaker');
    return { imageKey: key, imageUrl: buildPublicUrl('https://storage.test', 'bucket', key) };
  }
  async deleteEventSpeakerImage(key: string) {
    this.deleted.push(key);
  }
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('Admin events (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const storage = new FakeStorage();
  const suffix = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  const host1 = randomUUID();
  const host2 = randomUUID();
  const attendee = randomUUID();
  const ids = [adminId, host1, host2, attendee];
  let courseId: bigint;
  let deptId: bigint;
  let yearId: bigint;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(JwtVerifier)
      .useValue(new FakeVerifier())
      .overrideProvider(StorageService)
      .useValue(storage)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const course = await prisma.courses.create({ data: { name: `AE Course ${suffix}` } });
    courseId = course.course_id;
    const dept = await prisma.departments.create({ data: { name: `AE Dept ${suffix}`, course_id: courseId } });
    deptId = dept.department_id;
    const year = await prisma.academic_years.create({
      data: { name: `AE Year ${suffix}`, sort_order: -Math.floor(Math.random() * 1000000) - 4 },
    });
    yearId = year.academic_year_id;

    for (const id of ids) {
      await prisma.auth_users.create({ data: { id, email: `${id}@example.test` } });
      await prisma.public_users.create({
        data: { id, email: `${id}@example.test`, account_status: 'ACTIVE' },
      });
    }
    for (const [id, name] of [[host1, 'Host One'], [host2, 'Host Two']] as const) {
      await prisma.profiles.create({
        data: {
          id,
          full_name: name,
          enrollment_number: `AE-${name.replace(/\s/g, '')}-${suffix}`,
          phone_number: '+919876543210',
          avatar_url: `https://storage.test/${id}.jpg`,
          course_id: courseId,
          department_id: deptId,
          academic_year_id: yearId,
        },
      });
    }
  });

  afterAll(async () => {
    await prisma.events.deleteMany({ where: { title: { contains: suffix } } });
    await prisma.profiles.deleteMany({ where: { id: { in: [host1, host2] } } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: deptId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  function eventDto(overrides: Record<string, unknown> = {}) {
    return {
      title: `Admin Event ${suffix} ${randomUUID().slice(0, 4)}`,
      description: 'Desc',
      venue: 'Auditorium',
      startAt: '2030-01-01T10:00:00',
      endAt: '2030-01-01T12:00:00',
      registrationDeadline: '2030-01-01T09:00:00',
      capacity: 5,
      status: 'DRAFT',
      hostedBy: [host1],
      hostDescription: 'Hosts desc',
      ...overrides,
    };
  }

  async function createEvent(dto: Record<string, unknown>, withBanner = false) {
    let req = request(app.getHttpServer())
      .post('/api/admin/events')
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(dto));
    if (withBanner) {
      req = req.attach('banner', PNG, { filename: 'b.png', contentType: 'image/png' });
    }
    const res = await req.expect(201);
    return res.body;
  }

  it('creates an event with banner and validates fields/hosts/state', async () => {
    const dto = eventDto({ title: `Create Event ${suffix}` });
    const res = await request(app.getHttpServer())
      .post('/api/admin/events')
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(dto))
      .attach('banner', PNG, { filename: 'b.png', contentType: 'image/png' })
      .expect(201);
    expect(res.body).toMatchObject({
      title: `Create Event ${suffix}`,
      venue: 'Auditorium',
      capacity: 5,
      status: 'DRAFT',
      total_registered: 0,
      createdBy: adminId,
      hostedBy: [{ host_name: 'Host One', img_url: `https://storage.test/${host1}.jpg` }],
      speakers: [],
    });
    expect(res.body.bannerUrl).toMatch(new RegExp(`/events/\\d+/banners/banner\\.png$`));
    const row = await prisma.events.findUnique({
      where: { event_id: BigInt(res.body.eventId) },
    });
    expect(row?.banner_key).toMatch(/^events\/\d+\/banners\/banner\.png$/);

    const dup = await request(app.getHttpServer())
      .post('/api/admin/events')
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(eventDto({ title: `create event ${suffix}` })))
      .expect(400);
    expect(dup.text).toBe('Event title already exists');

    await request(app.getHttpServer())
      .post('/api/admin/events')
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(eventDto({ status: 'CANCELLED' })))
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('INVALID_EVENT_STATE'));

    await request(app.getHttpServer())
      .post('/api/admin/events')
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(eventDto({ hostedBy: [host1, host1] })))
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('INVALID_EVENT_HOST'));

    await request(app.getHttpServer())
      .post('/api/admin/events')
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(eventDto({ hostedBy: [randomUUID()] })))
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('INVALID_EVENT_HOST'));

    const badDates = await request(app.getHttpServer())
      .post('/api/admin/events')
      .set('Authorization', `Bearer admin|${adminId}`)
      .field(
        'event',
        JSON.stringify(
          eventDto({
            endAt: '2030-01-01T10:00:00',
            registrationDeadline: '2030-01-02T09:00:00',
          }),
        ),
      )
      .expect(400);
    expect(badDates.body.code).toBe('VALIDATION_FAILED');
    expect(badDates.body.errors.endAfterStart).toBeDefined();
  });

  it('lists and gets events', async () => {
    const dto = eventDto({ title: `List Event ${suffix}` });
    const created = await createEvent(dto);
    const list = await request(app.getHttpServer())
      .get(`/api/admin/events?status=DRAFT&sortBy=title&sortOrder=desc&page=0&size=100`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);
    const match = (list.body.content as Array<{ title: string }>).find(
      (e) => e.title === `List Event ${suffix}`,
    );
    expect(match).toBeDefined();

    await request(app.getHttpServer())
      .get(`/api/admin/events/${created.eventId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200)
      .expect((r) => expect(r.body.title).toBe(`List Event ${suffix}`));
    await request(app.getHttpServer())
      .get('/api/admin/events/999999999')
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(404);
    for (const q of ['sortBy=nope', 'sortOrder=sideways', 'page=-1', 'size=0']) {
      await request(app.getHttpServer())
        .get(`/api/admin/events?${q}`)
        .set('Authorization', `Bearer admin|${adminId}`)
        .expect(400);
    }
    await request(app.getHttpServer())
      .get('/api/admin/events?status=NOPE')
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
  });

  it('updates event fields, hosts, capacity and banner', async () => {
    const created = await createEvent(
      eventDto({ title: `Update Event ${suffix}` }),
      true,
    );
    const oldRow = await prisma.events.findUnique({
      where: { event_id: BigInt(created.eventId) },
    });
    const oldBannerKey = oldRow?.banner_key ?? '';
    expect(oldBannerKey).not.toBe('');
    storage.deleted = [];
    const updated = await request(app.getHttpServer())
      .put(`/api/admin/events/${created.eventId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .field(
        'event',
        JSON.stringify(
          eventDto({
            title: `Updated Event ${suffix}`,
            venue: 'New Hall',
            capacity: 10,
            status: 'UPCOMING',
            hostedBy: [host2],
          }),
        ),
      )
      .attach('banner', PNG, { filename: 'b.png', contentType: 'image/png' })
      .expect(200);
    expect(updated.body).toMatchObject({
      title: `Updated Event ${suffix}`,
      venue: 'New Hall',
      capacity: 10,
      status: 'UPCOMING',
      hostedBy: [{ host_name: 'Host Two' }],
    });
    expect(storage.deleted).toContain(oldBannerKey);

    // capacity lower than registrations
    await prisma.event_registrations.createMany({
      data: [host1, host2].map((userId) => ({
        event_id: BigInt(created.eventId),
        user_id: userId,
        status: 'CONFIRMED',
      })),
    });
    await request(app.getHttpServer())
      .put(`/api/admin/events/${created.eventId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(eventDto({ title: `Updated Event ${suffix}`, status: 'UPCOMING', capacity: 1 })))
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('INVALID_EVENT_QUERY'));

    // clearing capacity (unlimited) is allowed
    const unlimited = await request(app.getHttpServer())
      .put(`/api/admin/events/${created.eventId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .field(
        'event',
        JSON.stringify(
          eventDto({ title: `Updated Event ${suffix}`, status: 'UPCOMING', capacity: null }),
        ),
      )
      .expect(200);
    expect(unlimited.body.capacity).toBeNull();
  });

  it('returns hosts without profiles with null profile fields in admin and public event responses', async () => {
    const created = await createEvent(
      eventDto({
        title: `Host Without Profile ${suffix}`,
        hostedBy: [attendee],
      }),
    );
    const eventId = created.eventId as number;
    expect(created.hostedBy).toEqual([
      { user_id: attendee, host_name: null, img_url: null },
    ]);
    await request(app.getHttpServer())
      .patch(`/api/admin/events/${eventId}/publish`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);

    const adminList = await request(app.getHttpServer())
      .get('/api/admin/events?page=0&size=20&sortBy=startAt&sortOrder=ASC')
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);
    const adminEvent = adminList.body.content.find(
      (event: { eventId: number }) => event.eventId === eventId,
    );
    expect(adminEvent.hostedBy).toEqual([
      { user_id: attendee, host_name: null, img_url: null },
    ]);

    const publicList = await request(app.getHttpServer())
      .get('/api/events?page=0&size=50')
      .expect(200);
    const publicEvent = publicList.body.content.find(
      (event: { eventId: number }) => event.eventId === eventId,
    );
    expect(publicEvent.hostedBy).toEqual([
      { user_id: attendee, host_name: null, img_url: null },
    ]);

    await request(app.getHttpServer())
      .get(`/api/events/${eventId}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.hostedBy).toEqual([
          { user_id: attendee, host_name: null, img_url: null },
        ]);
      });
  }, 30000);

  it('applies lifecycle transitions and preserves quirks', async () => {
    const created = await createEvent(eventDto({ title: `Lifecycle Event ${suffix}` }));
    const id = created.eventId;
    await request(app.getHttpServer())
      .patch(`/api/admin/events/${id}/publish`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200)
      .expect((r) => expect(r.body.status).toBe('PUBLISHED'));
    await request(app.getHttpServer())
      .patch(`/api/admin/events/${id}/publish`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('INVALID_EVENT_STATE'));

    // published event cannot be updated back to DRAFT
    await request(app.getHttpServer())
      .put(`/api/admin/events/${id}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(eventDto({ title: `Lifecycle Event ${suffix}`, status: 'DRAFT' })))
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('INVALID_EVENT_STATE'));

    await request(app.getHttpServer())
      .patch(`/api/admin/events/${id}/cancel`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200)
      .expect((r) => expect(r.body.status).toBe('CANCELLED'));
    await request(app.getHttpServer())
      .patch(`/api/admin/events/${id}/cancel`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(409);
    await request(app.getHttpServer())
      .put(`/api/admin/events/${id}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(eventDto({ title: `Lifecycle Event ${suffix}`, status: 'DRAFT' })))
      .expect(409);

    // completed requires published + deadline passed + started
    const future = await createEvent(eventDto({ title: `Future Completed ${suffix}` }));
    await request(app.getHttpServer())
      .patch(`/api/admin/events/${future.eventId}/publish`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/admin/events/${future.eventId}/completed`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(409)
      .expect((r) => expect(r.body.detail).toBe('Registration deadline is not over yet'));

    const past = await prisma.events.create({
      data: {
        title: `Past Completed ${suffix}`,
        venue: 'Old Hall',
        start_at: new Date('2020-01-01T10:00:00Z'),
        end_at: new Date('2020-01-01T12:00:00Z'),
        registration_deadline: new Date('2020-01-01T09:00:00Z'),
        status: 'PUBLISHED',
        created_by: adminId,
        capacity: 5,
      },
    });
    await request(app.getHttpServer())
      .patch(`/api/admin/events/${past.event_id}/completed`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(200)
      .expect((r) => expect(r.body.status).toBe('COMPLETED'));
    // completed events can be deleted too
    await request(app.getHttpServer())
      .delete(`/api/admin/events/${past.event_id}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(204);
    const gone = await prisma.events.findUnique({
      where: { event_id: past.event_id },
    });
    expect(gone).toBeNull();
  });

  it('allows a registration deadline after the event starts', async () => {
    const dto = eventDto({
      title: `Late Registration ${suffix}`,
      registrationDeadline: '2030-01-01T18:00:00',
    });
    const created = await request(app.getHttpServer())
      .post('/api/admin/events')
      .set('Authorization', `Bearer admin|${adminId}`)
      .field('event', JSON.stringify(dto))
      .expect(201);
    expect(created.body.registrationDeadline).toBe('2030-01-01T18:00:00');

    const updated = await request(app.getHttpServer())
      .put(`/api/admin/events/${created.body.eventId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .field(
        'event',
        JSON.stringify(
          eventDto({
            title: `Late Registration ${suffix}`,
            registrationDeadline: '2030-01-01T20:00:00',
          }),
        ),
      )
      .expect(200);
    expect(updated.body.registrationDeadline).toBe('2030-01-01T20:00:00');
  });

  it('deletes events and schedules banner/speaker cleanup', async () => {
    const created = await createEvent(
      eventDto({ title: `Delete Event ${suffix}` }),
      true,
    );
    const row = await prisma.events.findUnique({
      where: { event_id: BigInt(created.eventId) },
    });
    const speaker = await prisma.event_speakers.create({
      data: {
        event_id: BigInt(created.eventId),
        name: 'Speaker',
        image_key: 'events/1/speakers/1/s.jpg',
      },
    });
    storage.deleted = [];
    await request(app.getHttpServer())
      .delete(`/api/admin/events/${created.eventId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(204);
    expect(row?.banner_key).toBeTruthy();
    expect(speaker.image_key).toBeTruthy();
    expect(storage.deleted).toEqual(
      expect.arrayContaining([row?.banner_key, speaker.image_key]),
    );
    await request(app.getHttpServer())
      .get(`/api/admin/events/${created.eventId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(404);
  });

  it('enforces ADMIN for all admin event routes', async () => {
    await request(app.getHttpServer()).get('/api/admin/events').expect(401);
    await request(app.getHttpServer())
      .get('/api/admin/events')
      .set('Authorization', `Bearer user|${host1}`)
      .expect(403);
    for (const [method, path] of [
      ['post', '/api/admin/events'],
      ['put', '/api/admin/events/1'],
      ['patch', '/api/admin/events/1/publish'],
      ['patch', '/api/admin/events/1/unpublish'],
      ['patch', '/api/admin/events/1/completed'],
      ['patch', '/api/admin/events/1/cancel'],
      ['delete', '/api/admin/events/1'],
      ['get', '/api/admin/events/1'],
    ] as const) {
      const req = request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer user|${host1}`);
      await req.expect(403);
    }
  });
});
