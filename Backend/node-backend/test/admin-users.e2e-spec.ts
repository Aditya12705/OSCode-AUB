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
    if (kind === 'admin') {
      return { userId: id, roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    if (kind === 'user') {
      return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    throw new Error('invalid');
  }
}

describe('Admin users (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  const userA = randomUUID();
  const userB = randomUUID();
  const ids = [userA, userB];
  let courseId: bigint;
  let deptId: bigint;
  let yearId: bigint;
  let userRoleId: bigint;
  let adminRoleId: bigint;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(JwtVerifier)
      .useValue(new FakeVerifier())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const course = await prisma.courses.create({ data: { name: `AU Course ${suffix}` } });
    courseId = course.course_id;
    const dept = await prisma.departments.create({ data: { name: `AU Dept ${suffix}`, course_id: courseId } });
    deptId = dept.department_id;
    const year = await prisma.academic_years.create({
      data: { name: `AU Year ${suffix}`, sort_order: -Math.floor(Math.random() * 1000000) - 3 },
    });
    yearId = year.academic_year_id;
    userRoleId = (await prisma.roles.findUnique({ where: { role_name: 'USER' } }))!.role_id;
    adminRoleId = (await prisma.roles.findUnique({ where: { role_name: 'ADMIN' } }))!.role_id;

    for (const [id, email, status, roleId] of [
      [userA, `find-${suffix}@example.test`, 'ACTIVE', userRoleId],
      [userB, `admin-${suffix}@example.test`, 'DISABLED', adminRoleId],
    ] as const) {
      await prisma.auth_users.create({ data: { id, email } });
      await prisma.public_users.create({
        data: {
          id,
          email,
          account_status: status,
          users_roles: { create: [{ role_id: roleId }] },
        },
      });
    }
    await prisma.profiles.create({
      data: {
        id: userA,
        full_name: `FindMe ${suffix}`,
        enrollment_number: `AUENR-${suffix}`,
        phone_number: '+919876543210',
        course_id: courseId,
        department_id: deptId,
        academic_year_id: yearId,
      },
    });
  });

  afterAll(async () => {
    await prisma.profiles.deleteMany({ where: { id: { in: ids } } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: deptId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  it('lists and filters users with profile details', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/users?search=${encodeURIComponent(`FindMe ${suffix}`)}`)
      .set('Authorization', 'Bearer admin|x')
      .expect(200);
    expect(res.body.content).toHaveLength(1);
    expect(res.body.content[0].user).toMatchObject({
      id: userA,
      email: `find-${suffix}@example.test`,
      accountStatus: 'ACTIVE',
      roles: ['USER'],
    });
    expect(res.body.content[0].profile.fullName).toBe(`FindMe ${suffix}`);

    const filtered = await request(app.getHttpServer())
      .get(`/api/admin/users?role=user&courseId=${courseId}&accountStatus=ACTIVE&sortBy=email&sortOrder=desc&page=0&size=10`)
      .set('Authorization', 'Bearer admin|x')
      .expect(200);
    expect(filtered.body.content.some((e: { user: { id: string } }) => e.user.id === userA)).toBe(true);

    for (const [query, key] of [['page=-1', 'list.page'], ['size=0', 'list.size'], ['size=101', 'list.size'], ['sortBy=nope', 'list.sortBy'], ['sortOrder=up', 'list.sortOrder']]) {
      const res = await request(app.getHttpServer())
        .get(`/api/admin/users?${query}`)
        .set('Authorization', 'Bearer admin|x')
        .expect(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
      expect(res.body.errors[key]).toBeDefined();
    }
    await request(app.getHttpServer())
      .get('/api/admin/users?accountStatus=NOPE')
      .set('Authorization', 'Bearer admin|x')
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
  });

  it('looks up by email and activates/disables', async () => {
    await request(app.getHttpServer())
      .get(`/api/admin/users/by-email?email=${encodeURIComponent(`find-${suffix}@example.test`)}`)
      .set('Authorization', 'Bearer admin|x')
      .expect(200)
      .expect((r) => expect(r.body.id).toBe(userA));
    await request(app.getHttpServer())
      .get('/api/admin/users/by-email?email=missing@example.test')
      .set('Authorization', 'Bearer admin|x')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('USER_NOT_FOUND'));
    await request(app.getHttpServer())
      .get('/api/admin/users/by-email')
      .set('Authorization', 'Bearer admin|x')
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));

    await request(app.getHttpServer())
      .patch(`/api/admin/users/${userA}/disable`)
      .set('Authorization', 'Bearer admin|x')
      .expect(200)
      .expect((r) => expect(r.body.accountStatus).toBe('DISABLED'));
    await request(app.getHttpServer())
      .patch(`/api/admin/users/${userA}/activate`)
      .set('Authorization', 'Bearer admin|x')
      .expect(200)
      .expect((r) => expect(r.body.accountStatus).toBe('ACTIVE'));
    await request(app.getHttpServer())
      .patch('/api/admin/users/not-a-uuid/activate')
      .set('Authorization', 'Bearer admin|x')
      .expect(500)
      .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
    await request(app.getHttpServer())
      .patch(`/api/admin/users/${randomUUID()}/activate`)
      .set('Authorization', 'Bearer admin|x')
      .expect(404);
  });

  it('manages roles', async () => {
    const available = await request(app.getHttpServer())
      .get('/api/admin/users/roles')
      .set('Authorization', 'Bearer admin|x')
      .expect(200);
    expect(available.body.map((r: { roleName: string }) => r.roleName)).toEqual(
      expect.arrayContaining(['ADMIN', 'USER']),
    );
    await request(app.getHttpServer())
      .get(`/api/admin/users/${userA}/roles`)
      .set('Authorization', 'Bearer admin|x')
      .expect(200)
      .expect((r) => expect(r.body).toEqual([{ roleId: Number(userRoleId), roleName: 'USER' }]));

    const assigned = await request(app.getHttpServer())
      .post(`/api/admin/users/${userA}/roles`)
      .set('Authorization', 'Bearer admin|x')
      .send({ roleId: Number(adminRoleId) })
      .expect(200);
    expect(assigned.body).toEqual([
      { roleId: Number(adminRoleId), roleName: 'ADMIN' },
      { roleId: Number(userRoleId), roleName: 'USER' },
    ]);
    await request(app.getHttpServer())
      .post(`/api/admin/users/${userA}/roles`)
      .set('Authorization', 'Bearer admin|x')
      .send({ roleId: Number(adminRoleId) })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/admin/users/${userA}/roles`)
      .set('Authorization', 'Bearer admin|x')
      .send({ roleId: 999999999 })
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('USER_ROLE_NOT_FOUND'));

    await request(app.getHttpServer())
      .delete(`/api/admin/users/${userA}/roles/${adminRoleId}`)
      .set('Authorization', 'Bearer admin|x')
      .expect(204);
    await request(app.getHttpServer())
      .delete(`/api/admin/users/${userA}/roles/${adminRoleId}`)
      .set('Authorization', 'Bearer admin|x')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('USER_ROLE_NOT_FOUND'));
  });

  it('enforces ADMIN on all routes', async () => {
    await request(app.getHttpServer()).get('/api/admin/users').expect(401);
    await request(app.getHttpServer())
      .get('/api/admin/users')
      .set('Authorization', 'Bearer user|x')
      .expect(403);
    for (const [method, path] of [
      ['get', '/api/admin/users/roles'],
      ['patch', `/api/admin/users/${userA}/disable`],
      ['post', `/api/admin/users/${userA}/roles`],
      ['delete', `/api/admin/users/${userA}/roles/${userRoleId}`],
    ] as const) {
      const req = request(app.getHttpServer())
        [method](path)
        .set('Authorization', 'Bearer user|x');
      await req.expect(403);
    }
  });
});
