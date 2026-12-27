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
    if (kind === 'profile') {
      return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    if (kind === 'admin') {
      return { userId: 'admin-id', roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    throw new Error('invalid');
  }
}

class FakeStorage {
  deleted: string[] = [];
  async uploadProfileImage(userId: string, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(`users/${userId}/profile`, extension, 'img');
    return {
      imageKey: key,
      imageUrl: buildPublicUrl('https://storage.test', 'bucket', key),
    };
  }
  async deleteProfileImage(key: string) {
    this.deleted.push(key);
  }
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('Profiles /me (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const storage = new FakeStorage();
  const suffix = randomUUID().slice(0, 8);
  const userId = randomUUID();
  const otherUserId = randomUUID();
  const authIds = [userId, otherUserId];
  let courseId: bigint;
  let departmentId: bigint;
  let specializationId: bigint;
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

    const course = await prisma.courses.create({ data: { name: `P Course ${suffix}` } });
    courseId = course.course_id;
    const dept = await prisma.departments.create({
      data: { name: `P Dept ${suffix}`, course_id: courseId },
    });
    departmentId = dept.department_id;
    const spec = await prisma.specializations.create({
      data: { name: `P Spec ${suffix}`, department_id: departmentId },
    });
    specializationId = spec.specialization_id;
    const year = await prisma.academic_years.create({
      data: { name: `P Year ${suffix}`, sort_order: -Math.floor(Math.random() * 1000000) - 1 },
    });
    yearId = year.academic_year_id;

    for (const id of authIds) {
      await prisma.auth_users.create({ data: { id, email: `${id}@example.test` } });
    }
    await prisma.public_users.create({
      data: { id: userId, email: `${userId}@example.test`, account_status: 'ACTIVE' },
    });
    await prisma.public_users.create({
      data: { id: otherUserId, email: `${otherUserId}@example.test`, account_status: 'ACTIVE' },
    });
  });

  afterAll(async () => {
    await prisma.profiles.deleteMany({ where: { id: { in: authIds } } });
    await prisma.public_users.deleteMany({ where: { id: { in: authIds } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: authIds } } });
    await prisma.specializations.deleteMany({ where: { specialization_id: specializationId } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: departmentId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  const validProfile = () => ({
    fullName: 'Test Student',
    enrollmentNumber: `ENR-${suffix}`,
    phoneNumber: '+91 9876543210',
    courseId: Number(courseId),
    departmentId: Number(departmentId),
    specializationId: Number(specializationId),
    academicYearId: Number(yearId),
  });

  it('creates, reads and updates a profile', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/profiles/me')
      .set('Authorization', `Bearer profile|${userId}`)
      .field('profile', JSON.stringify(validProfile()))
      .expect(201);
    expect(created.body).toMatchObject({
      userId,
      fullName: 'Test Student',
      enrollmentNumber: `ENR-${suffix}`,
      phoneNumber: '+91 9876543210',
      avatarUrl: null,
      specialization: {
        id: Number(specializationId),
        parentId: Number(departmentId),
      },
    });

    const duplicate = await request(app.getHttpServer())
      .post('/api/v1/profiles/me')
      .set('Authorization', `Bearer profile|${userId}`)
      .field('profile', JSON.stringify(validProfile()))
      .expect(409);
    expect(duplicate.body.code).toBe('PROFILE_CONFLICT');

    const get = await request(app.getHttpServer())
      .get('/api/v1/profiles/me')
      .set('Authorization', `Bearer profile|${userId}`)
      .expect(200);
    expect(get.body.fullName).toBe('Test Student');

    await request(app.getHttpServer())
      .patch('/api/v1/profiles/me/name')
      .set('Authorization', `Bearer profile|${userId}`)
      .send({ fullName: 'Renamed Student' })
      .expect(200)
      .expect((res) => expect(res.body.fullName).toBe('Renamed Student'));

    await request(app.getHttpServer())
      .patch('/api/v1/profiles/me/enrollment-number')
      .set('Authorization', `Bearer profile|${userId}`)
      .send({ enrollmentNumber: `ENR2-${suffix}` })
      .expect(200);

    for (const payload of [
      {},
      { phoneNumber: 12345 },
      { phoneNumber: '+91 1234567890' },
      { phoneNumber: null },
    ]) {
      const res = await request(app.getHttpServer())
        .patch('/api/v1/profiles/me/phone-number')
        .set('Authorization', `Bearer profile|${userId}`)
        .send(payload)
        .expect(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
      expect(res.body.errors.phoneNumberValid).toBeDefined();
    }
    await request(app.getHttpServer())
      .patch('/api/v1/profiles/me/phone-number')
      .set('Authorization', `Bearer profile|${userId}`)
      .send({ phoneNumber: '+919876543210' })
      .expect(200);

    await request(app.getHttpServer())
      .patch('/api/v1/profiles/me/academic-details')
      .set('Authorization', `Bearer profile|${userId}`)
      .send({
        courseId: Number(courseId),
        departmentId: Number(departmentId),
        academicYearId: Number(yearId),
      })
      .expect(200)
      .expect((res) => expect(res.body.specialization).toBeNull());
  });

  it('validates profile inputs and academic references', async () => {
    const bad = await request(app.getHttpServer())
      .post('/api/v1/profiles/me')
      .set('Authorization', `Bearer profile|${userId}`)
      .field('profile', JSON.stringify({ ...validProfile(), fullName: '' }))
      .expect(400);
    expect(bad.body.code).toBe('VALIDATION_FAILED');

    const invalidRef = await request(app.getHttpServer())
      .post('/api/v1/profiles/me')
      .set('Authorization', `Bearer profile|${otherUserId}`)
      .field(
        'profile',
        JSON.stringify({
          ...validProfile(),
          enrollmentNumber: `ENR-OTHER-${suffix}`,
          courseId: 999999999,
        }),
      )
      .expect(400);
    expect(invalidRef.body.code).toBe('INVALID_PROFILE_INPUT');

    await request(app.getHttpServer())
      .get('/api/v1/profiles/me')
      .set('Authorization', `Bearer profile|${otherUserId}`)
      .expect(404)
      .expect((res) => expect(res.body.code).toBe('PROFILE_NOT_FOUND'));
  });

  it('uploads and deletes the profile image', async () => {
    const uploaded = await request(app.getHttpServer())
      .patch('/api/v1/profiles/me/profile-image')
      .set('Authorization', `Bearer profile|${userId}`)
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(200);
    expect(uploaded.body.avatarUrl).toBe(
      `https://storage.test/bucket/users/${userId}/profile/img.png`,
    );
    let row = await prisma.profiles.findUnique({ where: { id: userId } });
    expect(row?.avatar_key).toBe(`users/${userId}/profile/img.png`);

    await request(app.getHttpServer())
      .patch('/api/v1/profiles/me/profile-image')
      .set('Authorization', `Bearer profile|${userId}`)
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(200);
    expect(storage.deleted).toContain(`users/${userId}/profile/img.png`);

    storage.deleted = [];
    await request(app.getHttpServer())
      .delete('/api/v1/profiles/me/profile-image')
      .set('Authorization', `Bearer profile|${userId}`)
      .expect(204);
    row = await prisma.profiles.findUnique({ where: { id: userId } });
    expect(row?.avatar_key).toBeNull();
    expect(storage.deleted).toEqual([`users/${userId}/profile/img.png`]);

    await request(app.getHttpServer())
      .patch('/api/v1/profiles/me/profile-image')
      .set('Authorization', `Bearer profile|${userId}`)
      .expect(500)
      .expect((res) => expect(res.body.code).toBe('INTERNAL_ERROR'));
  });

  it('requires USER auth and rejects ADMIN', async () => {
    await request(app.getHttpServer()).get('/api/v1/profiles/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/profiles/me')
      .set('Authorization', 'Bearer admin')
      .expect(403);
  });
});
