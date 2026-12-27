import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Public events (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  const hostId = randomUUID();
  const attendeeId = randomUUID();
  const authIds = [hostId, attendeeId];
  const eventIds: bigint[] = [];
  let courseId: bigint;
  let deptId: bigint;
  let yearId: bigint;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const course = await prisma.courses.create({ data: { name: `E Course ${suffix}` } });
    courseId = course.course_id;
    const dept = await prisma.departments.create({ data: { name: `E Dept ${suffix}`, course_id: courseId } });
    deptId = dept.department_id;
    const year = await prisma.academic_years.create({
      data: { name: `E Year ${suffix}`, sort_order: -Math.floor(Math.random() * 1000000) - 2 },
    });
    yearId = year.academic_year_id;

    for (const id of authIds) {
      await prisma.auth_users.create({ data: { id, email: `${id}@example.test` } });
      await prisma.public_users.create({
        data: { id, email: `${id}@example.test`, account_status: 'ACTIVE' },
      });
    }
    await prisma.profiles.create({
      data: {
        id: hostId,
        full_name: 'Host Person',
        enrollment_number: `HOST-${suffix}`,
        phone_number: '+919876543210',
        avatar_url: 'https://storage.test/avatar.jpg',
        course_id: courseId,
        department_id: deptId,
        academic_year_id: yearId,
      },
    });

    const makeEvent = async (title: string, status: string, startAt: string) => {
      const event = await prisma.events.create({
        data: {
          title: `${title} ${suffix}`,
          venue: 'Hall',
          start_at: new Date(startAt),
          end_at: new Date(new Date(startAt).getTime() + 3600_000),
          registration_deadline: new Date(new Date(startAt).getTime() - 3600_000),
          status,
          created_by: hostId,
          capacity: 10,
          host_description: 'Host description',
          event_hosts: { create: [{ user_id: hostId }] },
          event_speakers: {
            create: [{ name: 'Speaker One', designation: 'CTO', organisation: 'Org' }],
          },
        },
      });
      eventIds.push(event.event_id);
      return event;
    };

    const published = await makeEvent('Published Event', 'PUBLISHED', '2027-01-01T10:00:00Z');
    await makeEvent('Upcoming Event', 'UPCOMING', '2027-01-02T10:00:00Z');
    await makeEvent('Draft Event', 'DRAFT', '2027-01-03T10:00:00Z');
    await makeEvent('Cancelled Event', 'CANCELLED', '2027-01-04T10:00:00Z');
    await makeEvent('Completed Event', 'COMPLETED', '2027-01-05T10:00:00Z');
    await prisma.event_registrations.create({
      data: { event_id: published.event_id, user_id: attendeeId },
    });
    (globalThis as Record<string, unknown>).__publishedEventId = Number(published.event_id);
  });

  afterAll(async () => {
    await prisma.events.deleteMany({ where: { event_id: { in: eventIds } } });
    await prisma.profiles.deleteMany({ where: { id: hostId } });
    await prisma.public_users.deleteMany({ where: { id: { in: authIds } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: authIds } } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: deptId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  it('lists public events sorted by startAt then eventId', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events?page=0&size=100')
      .expect(200);
    expect(res.body.page).toBe(0);
    expect(res.body.size).toBe(100);
    expect(typeof res.body.totalElements).toBe('number');
    const our = (res.body.content as Array<{ title: string; status: string }>).filter((e) =>
      e.title.endsWith(suffix),
    );
    expect(our.map((e) => e.title)).toEqual([
      `Published Event ${suffix}`,
      `Upcoming Event ${suffix}`,
      `Completed Event ${suffix}`,
    ]);
  });

  it('returns a published event with hosts, speakers and registration count', async () => {
    const id = (globalThis as Record<string, unknown>).__publishedEventId as number;
    const res = await request(app.getHttpServer())
      .get(`/api/events/${id}`)
      .expect(200);
    expect(res.body).toMatchObject({
      eventId: id,
      title: `Published Event ${suffix}`,
      venue: 'Hall',
      capacity: 10,
      total_registered: 1,
      status: 'PUBLISHED',
      createdBy: hostId,
      hostedBy: [{ host_name: 'Host Person', img_url: 'https://storage.test/avatar.jpg' }],
      speakers: [
        { name: 'Speaker One', designation: 'CTO', organisation: 'Org', imageUrl: null },
      ],
      startAt: '2027-01-01T10:00:00',
    });
    expect(res.body).not.toHaveProperty('hostedBy.0.fullName');
  });

  it('returns 404 for non-public and missing events', async () => {
    const draft = await prisma.events.findFirst({
      where: { title: `Draft Event ${suffix}` },
    });
    await request(app.getHttpServer())
      .get(`/api/events/${draft!.event_id}`)
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_FOUND'));
    await request(app.getHttpServer())
      .get('/api/events/999999999')
      .expect(404);
  });

  it('validates pagination and eventId', async () => {
    await request(app.getHttpServer()).get('/api/events?page=abc').expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
    for (const [query, key] of [['page=-1', 'list.page'], ['size=0', 'list.size'], ['size=101', 'list.size']]) {
      const res = await request(app.getHttpServer())
        .get(`/api/events?${query}`)
        .expect(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
      expect(res.body.errors[key]).toBeDefined();
    }
    await request(app.getHttpServer())
      .get('/api/events/abc')
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
    await request(app.getHttpServer())
      .get('/api/events/0')
      .expect(400)
      .expect((r) => {
        expect(r.body.code).toBe('VALIDATION_FAILED');
        expect(r.body.errors['get.eventId']).toBeDefined();
      });
  });
});
