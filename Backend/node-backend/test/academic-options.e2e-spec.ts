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
    if (rawJwt === 'user') {
      return { userId: 'user-id', roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    if (rawJwt === 'admin') {
      return { userId: 'admin-id', roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    throw new Error('invalid');
  }
}

describe('Academic options (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  let courseId: bigint;
  let departmentId: bigint;
  let specializationId: bigint;
  let yearId: bigint;
  const sortOrder = -Math.floor(Math.random() * 1000000) - 1;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(JwtVerifier)
      .useValue(new FakeVerifier())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const course = await prisma.courses.create({
      data: { name: `Test Course ${suffix}` },
    });
    courseId = course.course_id;
    const department = await prisma.departments.create({
      data: { name: `Test Dept ${suffix}`, course_id: courseId },
    });
    departmentId = department.department_id;
    const specialization = await prisma.specializations.create({
      data: { name: `Test Spec ${suffix}`, department_id: departmentId },
    });
    specializationId = specialization.specialization_id;
    const year = await prisma.academic_years.create({
      data: { name: `Test Year ${suffix}`, sort_order: sortOrder },
    });
    yearId = year.academic_year_id;
  });

  afterAll(async () => {
    await prisma.specializations.deleteMany({ where: { specialization_id: specializationId } });
    await prisma.academic_years.deleteMany({ where: { academic_year_id: yearId } });
    await prisma.departments.deleteMany({ where: { department_id: departmentId } });
    await prisma.courses.deleteMany({ where: { course_id: courseId } });
    await app.close();
  });

  it('returns options for a USER and filters by parent ids', async () => {
    const courses = await request(app.getHttpServer())
      .get('/api/v1/academic-options/courses')
      .set('Authorization', 'Bearer user')
      .expect(200);
    expect(courses.body.map((item: { name: string }) => item.name)).toEqual([
      'B.Tech', 'B.Sc', 'BCA', 'M.Sc', 'M.Tech', 'MCA', 'Ph.D', 'Other',
    ]);

    const depts = await request(app.getHttpServer())
      .get(`/api/v1/academic-options/departments?courseId=${courseId}`)
      .set('Authorization', 'Bearer user')
      .expect(200);
    expect(depts.body).toEqual([
      { id: Number(departmentId), name: `Test Dept ${suffix}`, parentId: Number(courseId) },
    ]);

    const specs = await request(app.getHttpServer())
      .get(`/api/v1/academic-options/specializations?departmentId=${departmentId}`)
      .set('Authorization', 'Bearer user')
      .expect(200);
    expect(specs.body).toEqual([
      {
        id: Number(specializationId),
        name: `Test Spec ${suffix}`,
        parentId: Number(departmentId),
      },
    ]);

    const years = await request(app.getHttpServer())
      .get('/api/v1/academic-options/academic-years')
      .set('Authorization', 'Bearer user')
      .expect(200);
    expect(years.body.map((item: { name: string }) => item.name)).toEqual([
      '1st Year', '2nd Year', '3rd Year', '4th Year',
    ]);
  });

  it('enforces auth and query validation', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/academic-options/courses')
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/academic-options/courses')
      .set('Authorization', 'Bearer admin')
      .expect(403);
    for (const [path, key, status] of [
      ['/api/v1/academic-options/departments?courseId=0', 'departments.courseId', 400],
      ['/api/v1/academic-options/departments?courseId=abc', 'departments.courseId', 400],
      ['/api/v1/academic-options/specializations?departmentId=0', 'specializations.departmentId', 400],
    ] as const) {
      const res = await request(app.getHttpServer())
        .get(path)
        .set('Authorization', 'Bearer user')
        .expect(status);
      if (status === 400) {
        expect(res.body.code).toBe('VALIDATION_FAILED');
        expect(res.body.errors[key as string]).toBeDefined();
      } else {
        expect(res.body.code).toBe('INTERNAL_ERROR');
      }
    }
  });
});
