import { randomUUID } from 'node:crypto';
import { jest } from '@jest/globals';
jest.setTimeout(60000);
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
    if (kind === 'profile') {
      return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    throw new Error('invalid');
  }
}

class FakeStorage {
  async uploadEventBanner(eventId: number, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(`events/${eventId}/banners`, extension, 'banner');
    return { imageKey: key, imageUrl: buildPublicUrl('https://storage.test', 'bucket', key) };
  }
  async deleteEventBanner() {}
  async uploadEventSpeakerImage(eventId: number, speakerId: number, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(`events/${eventId}/speakers/${speakerId}`, extension, 'speaker');
    return { imageKey: key, imageUrl: buildPublicUrl('https://storage.test', 'bucket', key) };
  }
  async deleteEventSpeakerImage() {}
  async uploadProfileImage(userId: string, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(`users/${userId}/profile`, extension, 'profile');
    return { imageKey: key, imageUrl: buildPublicUrl('https://storage.test', 'bucket', key) };
  }
  async deleteProfileImage() {}
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('Multipart JSON file parts (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  const hostId = randomUUID();
  const profileUsers = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  const ids = [adminId, hostId, ...profileUsers];
  let courseId: bigint;
  let departmentId: bigint;
  let specializationId: bigint;
  let yearId: bigint;
  let eventId: number;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(JwtVerifier)
      .useValue(new FakeVerifier())
      .overrideProvider(StorageService)
      .useValue(new FakeStorage())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const course = await prisma.courses.create({ data: { name: `MP Course ${suffix}` } });
    courseId = course.course_id;
    const dept = await prisma.departments.create({
      data: { name: `MP Dept ${suffix}`, course_id: courseId },
    });
    departmentId = dept.department_id;
    const spec = await prisma.specializations.create({
      data: { name: `MP Spec ${suffix}`, department_id: departmentId },
    });
    specializationId = spec.specialization_id;
    const year = await prisma.academic_years.create({
      data: { name: `MP Year ${suffix}`, sort_order: -Math.floor(Math.random() * 1000000) - 7 },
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
        id: hostId,
        full_name: 'Host Person',
        enrollment_number: `MP-HOST-${suffix}`,
        phone_number: '+919876543210',
        course_id: courseId,
        department_id: departmentId,
        academic_year_id: yearId,
      },
    });
  });

  afterAll(async () => {
    await prisma.events.deleteMany({ where: { title: { contains: suffix } } });
    await prisma.profiles.deleteMany({ where: { id: { in: ids } } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.specializations.deleteMany({ where: { specialization_id: specializationId } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: departmentId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  function eventDto(overrides: Record<string, unknown> = {}) {
    return {
      title: `MP Event ${suffix}`,
      description: 'Desc',
      venue: 'Auditorium',
      startAt: '2030-01-01T10:00:00',
      endAt: '2030-01-01T12:00:00',
      registrationDeadline: '2030-01-01T09:00:00',
      capacity: 10,
      status: 'DRAFT',
      hostedBy: [hostId],
      hostDescription: 'Host desc',
      ...overrides,
    };
  }

  function profileDto(overrides: Record<string, unknown> = {}) {
    return {
      fullName: 'Profile Person',
      enrollmentNumber: `MP-ENR-${randomUUID().slice(0, 8)}`,
      phoneNumber: '+91 9876543210',
      courseId: Number(courseId),
      departmentId: Number(departmentId),
      specializationId: Number(specializationId),
      academicYearId: Number(yearId),
      ...overrides,
    };
  }

  function attachJson(req: request.Test, field: string, value: unknown) {
    return req.attach(field, Buffer.from(JSON.stringify(value)), {
      filename: `${field}.json`,
      contentType: 'application/json',
    });
  }

  it('creates and updates events from an event JSON file part with and without banner', async () => {
    const created = await attachJson(
      request(app.getHttpServer())
        .post('/api/admin/events')
        .set('Authorization', `Bearer admin|${adminId}`),
      'event',
      eventDto(),
    ).expect(201);
    eventId = created.body.eventId;
    expect(created.body.bannerUrl).toBeNull();

    const createdWithBanner = await attachJson(
      request(app.getHttpServer())
        .post('/api/admin/events')
        .set('Authorization', `Bearer admin|${adminId}`),
      'event',
      eventDto({ title: `MP Event Banner ${suffix}` }),
    )
      .attach('banner', PNG, { filename: 'banner.png', contentType: 'image/png' })
      .expect(201);
    expect(createdWithBanner.body.bannerUrl).toContain(`/events/${createdWithBanner.body.eventId}/banners/`);

    const updated = await attachJson(
      request(app.getHttpServer())
        .put(`/api/admin/events/${eventId}`)
        .set('Authorization', `Bearer admin|${adminId}`),
      'event',
      eventDto({ title: `MP Event Updated ${suffix}` }),
    ).expect(200);
    expect(updated.body.title).toBe(`MP Event Updated ${suffix}`);

    const updatedWithBanner = await attachJson(
      request(app.getHttpServer())
        .put(`/api/admin/events/${eventId}`)
        .set('Authorization', `Bearer admin|${adminId}`),
      'event',
      eventDto({ title: `MP Event Updated ${suffix}` }),
    )
      .attach('banner', PNG, { filename: 'banner.png', contentType: 'image/png' })
      .expect(200);
    expect(updatedWithBanner.body.bannerUrl).toContain(`/events/${eventId}/banners/`);
  });

  it('creates and updates speakers from a speaker JSON file part with and without image', async () => {
    const created = await attachJson(
      request(app.getHttpServer())
        .post(`/api/admin/events/${eventId}/speakers`)
        .set('Authorization', `Bearer admin|${adminId}`),
      'speaker',
      { name: 'JSON Speaker', designation: 'Engineer' },
    ).expect(201);
    expect(created.body.imageUrl).toBeNull();

    const createdWithImage = await attachJson(
      request(app.getHttpServer())
        .post(`/api/admin/events/${eventId}/speakers`)
        .set('Authorization', `Bearer admin|${adminId}`),
      'speaker',
      { name: 'JSON Speaker Image' },
    )
      .attach('image', PNG, { filename: 'speaker.png', contentType: 'image/png' })
      .expect(201);
    expect(createdWithImage.body.imageUrl).toContain('/speakers/');

    const updated = await attachJson(
      request(app.getHttpServer())
        .put(`/api/admin/events/${eventId}/speakers/${created.body.speakerId}`)
        .set('Authorization', `Bearer admin|${adminId}`),
      'speaker',
      { name: 'JSON Speaker Updated' },
    ).expect(200);
    expect(updated.body.name).toBe('JSON Speaker Updated');

    const updatedWithImage = await attachJson(
      request(app.getHttpServer())
        .put(`/api/admin/events/${eventId}/speakers/${created.body.speakerId}`)
        .set('Authorization', `Bearer admin|${adminId}`),
      'speaker',
      { name: 'JSON Speaker Updated Image' },
    )
      .attach('image', PNG, { filename: 'speaker.png', contentType: 'image/png' })
      .expect(200);
    expect(updatedWithImage.body.imageUrl).toContain(
      `/events/${eventId}/speakers/${created.body.speakerId}/`,
    );
  });

  it('creates self profiles from a profile JSON file part with and without image', async () => {
    const userIdWithoutImage = profileUsers[0];
    const created = await attachJson(
      request(app.getHttpServer())
        .post('/api/v1/profiles/me')
        .set('Authorization', `Bearer profile|${userIdWithoutImage}`),
      'profile',
      profileDto(),
    ).expect(201);
    expect(created.body.avatarUrl).toBeNull();

    const userIdWithImage = profileUsers[1];
    const createdWithImage = await attachJson(
      request(app.getHttpServer())
        .post('/api/v1/profiles/me')
        .set('Authorization', `Bearer profile|${userIdWithImage}`),
      'profile',
      profileDto(),
    )
      .attach('image', PNG, { filename: 'profile.png', contentType: 'image/png' })
      .expect(201);
    expect(createdWithImage.body.avatarUrl).toContain(`/users/${userIdWithImage}/profile/`);
  });

  it('creates admin profiles from a request JSON file part with and without image', async () => {
    const userIdWithoutImage = profileUsers[2];
    const created = await attachJson(
      request(app.getHttpServer())
        .post('/api/v1/admin/profiles')
        .set('Authorization', `Bearer admin|${adminId}`),
      'request',
      { userId: userIdWithoutImage, profile: profileDto() },
    ).expect(201);
    expect(created.body.avatarUrl).toBeNull();

    const userIdWithImage = profileUsers[3];
    const createdWithImage = await attachJson(
      request(app.getHttpServer())
        .post('/api/v1/admin/profiles')
        .set('Authorization', `Bearer admin|${adminId}`),
      'request',
      { userId: userIdWithImage, profile: profileDto() },
    )
      .attach('image', PNG, { filename: 'profile.png', contentType: 'image/png' })
      .expect(201);
    expect(createdWithImage.body.avatarUrl).toContain(`/users/${userIdWithImage}/profile/`);
  });
});
