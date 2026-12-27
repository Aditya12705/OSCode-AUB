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
    if (rawJwt === 'admin') return { userId: 'admin', roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    if (rawJwt === 'user') return { userId: 'user', roles: ['USER'], accountStatus: 'ACTIVE' };
    throw new Error('invalid');
  }
}

class FakeStorage {
  deleted: string[] = [];
  async uploadProfileImage(userId: string, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(`users/${userId}/profile`, extension, 'img');
    return { imageKey: key, imageUrl: buildPublicUrl('https://storage.test', 'bucket', key) };
  }
  async deleteProfileImage(key: string) {
    this.deleted.push(key);
  }
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('Admin profiles (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const storage = new FakeStorage();
  const suffix = randomUUID().slice(0, 8);
  const userA = randomUUID();
  const userB = randomUUID();
  const ids = [userA, userB];
  let courseId: bigint;
  let deptId: bigint;
  let specId: bigint;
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

    const course = await prisma.courses.create({ data: { name: `AP Course ${suffix}` } });
    courseId = course.course_id;
    const dept = await prisma.departments.create({ data: { name: `AP Dept ${suffix}`, course_id: courseId } });
    deptId = dept.department_id;
    const spec = await prisma.specializations.create({
      data: { name: `AP Spec ${suffix}`, department_id: deptId },
    });
    specId = spec.specialization_id;
    const year = await prisma.academic_years.create({
      data: { name: `AP Year ${suffix}`, sort_order: -Math.floor(Math.random() * 1000000) - 5 },
    });
    yearId = year.academic_year_id;
    for (const id of ids) {
      await prisma.auth_users.create({ data: { id, email: `${id}@example.test` } });
      await prisma.public_users.create({
        data: { id, email: `${id}@example.test`, account_status: 'ACTIVE' },
      });
    }
  });

  afterAll(async () => {
    await prisma.profiles.deleteMany({ where: { id: { in: ids } } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.specializations.deleteMany({ where: { specialization_id: specId } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: deptId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  function profileBody(enrollment = `APENR-${suffix}`) {
    return {
      fullName: `FindXxx ${suffix}`,
      enrollmentNumber: enrollment,
      phoneNumber: '+91 9876543210',
      courseId: Number(courseId),
      departmentId: Number(deptId),
      specializationId: Number(specId),
      academicYearId: Number(yearId),
    };
  }

  it('creates a profile via multipart request', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/profiles')
      .set('Authorization', 'Bearer admin')
      .field('request', JSON.stringify({ userId: userA, profile: profileBody() }))
      .expect(201);
    expect(res.body).toMatchObject({
      userId: userA,
      fullName: `FindXxx ${suffix}`,
      enrollmentNumber: `APENR-${suffix}`,
    });

    await request(app.getHttpServer())
      .post('/api/v1/admin/profiles')
      .set('Authorization', 'Bearer admin')
      .field('request', JSON.stringify({ userId: userA, profile: profileBody(`OTHER-${suffix}`) }))
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('PROFILE_CONFLICT'));

    await request(app.getHttpServer())
      .post('/api/v1/admin/profiles')
      .set('Authorization', 'Bearer admin')
      .field('request', JSON.stringify({ userId: userB, profile: profileBody() }))
      .expect(409)
      .expect((r) => expect(r.body.message ?? r.body.detail).toBe('Enrollment number is already in use'));

    await request(app.getHttpServer())
      .post('/api/v1/admin/profiles')
      .set('Authorization', 'Bearer admin')
      .field('request', JSON.stringify({ userId: randomUUID(), profile: profileBody(`X-${suffix}`) }))
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('USER_NOT_FOUND'));

    const bad = await request(app.getHttpServer())
      .post('/api/v1/admin/profiles')
      .set('Authorization', 'Bearer admin')
      .field('request', JSON.stringify({ userId: userB, profile: { ...profileBody(`Y-${suffix}`), fullName: '' } }))
      .expect(400);
    expect(bad.body.code).toBe('VALIDATION_FAILED');
  });

  it('lists, searches, gets and gets by enrollment', async () => {
    const list = await request(app.getHttpServer())
      .get(`/api/v1/admin/profiles?search=FindXxx&sortBy=createdAt&sortOrder=DESC`)
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(
      list.body.content.some((p: { userId: string }) => p.userId === userA),
    ).toBe(true);

    await request(app.getHttpServer())
      .get(`/api/v1/admin/profiles/${userA}`)
      .set('Authorization', 'Bearer admin')
      .expect(200)
      .expect((r) => expect(r.body.userId).toBe(userA));
    await request(app.getHttpServer())
      .get(`/api/v1/admin/profiles/enrollment/${encodeURIComponent(`APENR-${suffix}`)}`)
      .set('Authorization', 'Bearer admin')
      .expect(200)
      .expect((r) => expect(r.body.userId).toBe(userA));
    await request(app.getHttpServer())
      .get(`/api/v1/admin/profiles/enrollment/MISSING-${suffix}`)
      .set('Authorization', 'Bearer admin')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('PROFILE_NOT_FOUND'));
    await request(app.getHttpServer())
      .get(`/api/v1/admin/profiles/${randomUUID()}`)
      .set('Authorization', 'Bearer admin')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('PROFILE_NOT_FOUND'));
    await request(app.getHttpServer())
      .get('/api/v1/admin/profiles/not-uuid')
      .set('Authorization', 'Bearer admin')
      .expect(500);
    for (const q of ['page=-1', 'size=0', 'sortBy=nope', 'sortOrder=nope']) {
      await request(app.getHttpServer())
        .get(`/api/v1/admin/profiles?${q}`)
        .set('Authorization', 'Bearer admin')
        .expect(400);
    }
  });

  it('patches profile fields and images, and deletes the profile', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/profiles/${userA}/name`)
      .set('Authorization', 'Bearer admin')
      .send({ fullName: 'Renamed Admin' })
      .expect(200)
      .expect((r) => expect(r.body.fullName).toBe('Renamed Admin'));
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/profiles/${userA}/enrollment-number`)
      .set('Authorization', 'Bearer admin')
      .send({ enrollmentNumber: `APENR2-${suffix}` })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/profiles/${userA}/phone-number`)
      .set('Authorization', 'Bearer admin')
      .send({ phoneNumber: 123 })
      .expect(400)
      .expect((r) => expect(r.body.errors.phoneNumberValid).toBeDefined());
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/profiles/${userA}/phone-number`)
      .set('Authorization', 'Bearer admin')
      .send({ phoneNumber: '+919876543210' })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/profiles/${userA}/academic-details`)
      .set('Authorization', 'Bearer admin')
      .send({
        courseId: Number(courseId),
        departmentId: Number(deptId),
        academicYearId: Number(yearId),
      })
      .expect(200)
      .expect((r) => expect(r.body.specialization).toBeNull());

    const uploaded = await request(app.getHttpServer())
      .patch(`/api/v1/admin/profiles/${userA}/profile-image`)
      .set('Authorization', 'Bearer admin')
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(200);
    expect(uploaded.body.avatarUrl).toBe(
      `https://storage.test/bucket/users/${userA}/profile/img.png`,
    );
    storage.deleted = [];
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/profiles/${userA}/profile-image`)
      .set('Authorization', 'Bearer admin')
      .expect(204);
    expect(storage.deleted).toEqual([`users/${userA}/profile/img.png`]);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/profiles/${userA}/profile-image`)
      .set('Authorization', 'Bearer admin')
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(200);
    storage.deleted = [];
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/profiles/${userA}`)
      .set('Authorization', 'Bearer admin')
      .expect(204);
    expect(storage.deleted).toEqual([`users/${userA}/profile/img.png`]);
    await request(app.getHttpServer())
      .get(`/api/v1/admin/profiles/${userA}`)
      .set('Authorization', 'Bearer admin')
      .expect(404);
  });

  it('enforces ADMIN on base and subpaths', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/profiles').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/admin/profiles')
      .set('Authorization', 'Bearer user')
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/profiles/${userB}/name`)
      .set('Authorization', 'Bearer user')
      .send({ fullName: 'x' })
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/profiles/${userB}`)
      .set('Authorization', 'Bearer user')
      .expect(403);
  });
});
