import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { JwtVerifier } from '../src/auth/jwt-verifier.js';

class FakeVerifier {
  async verify(rawJwt: string) {
    if (rawJwt === 'admin') {
      return { userId: 'admin-id', roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    if (rawJwt === 'user') {
      return { userId: 'user-id', roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    throw new Error('invalid');
  }
}

describe('Admin team members CRUD (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdIds: bigint[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(JwtVerifier)
      .useValue(new FakeVerifier())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.team_members.deleteMany({ where: { id: { in: createdIds } } });
    }
    await app.close();
  });

  const valid = {
    name: '  Alice  ',
    position: ' Lead ',
    department: ' Eng ',
    bio: '   ',
    linkedinUrl: '',
    githubUrl: 'https://github.com/alice',
    email: 'alice@example.test',
    displayOrder: 7,
    unknownField: 'ignored',
  };

  it('creates, lists, updates and deletes a team member with ADMIN', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/admin/team-members')
      .set('Authorization', 'Bearer admin')
      .send(valid)
      .expect(201);
    const id = created.body.id as number;
    createdIds.push(BigInt(id));
    expect(created.body).toMatchObject({
      name: 'Alice',
      position: 'Lead',
      department: 'Eng',
      bio: null,
      linkedinUrl: null,
      githubUrl: 'https://github.com/alice',
      email: 'alice@example.test',
      displayOrder: 7,
      imageUrl: null,
    });
    expect(created.body).not.toHaveProperty('imageKey');

    const listed = await request(app.getHttpServer())
      .get('/api/admin/team-members')
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(listed.body.some((m: { id: number }) => m.id === id)).toBe(true);

    // Directly set image fields, then update profile; image must be preserved.
    const now = new Date('2026-03-12T10:30:00Z');
    await prisma.team_members.update({
      where: { id: BigInt(id) },
      data: {
        image_key: 'team-members/x/keep.jpg',
        image_url: 'https://storage.test/team-members/x/keep.jpg',
        created_at: now,
      },
    });
    const updated = await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}`)
      .set('Authorization', 'Bearer admin')
      .send({ ...valid, name: 'Alice Two', displayOrder: 3 })
      .expect(200);
    expect(updated.body).toMatchObject({
      name: 'Alice Two',
      displayOrder: 3,
      imageUrl: 'https://storage.test/team-members/x/keep.jpg',
    });
    const row = await prisma.team_members.findUnique({ where: { id: BigInt(id) } });
    expect(row?.image_key).toBe('team-members/x/keep.jpg');

    await request(app.getHttpServer())
      .delete(`/api/admin/team-members/${id}`)
      .set('Authorization', 'Bearer admin')
      .expect(204);
    createdIds.splice(createdIds.indexOf(BigInt(id)), 1);
    await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}`)
      .set('Authorization', 'Bearer admin')
      .send(valid)
      .expect(404)
      .expect((res) => expect(res.body.code).toBe('TEAM_MEMBER_NOT_FOUND'));
  });

  it('rejects invalid bodies with VALIDATION_FAILED', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/admin/team-members')
      .set('Authorization', 'Bearer admin')
      .send({ ...valid, name: '   ', email: 'not-an-email', displayOrder: 'x' })
      .expect(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.errors.name).toBeDefined();
    expect(res.body.errors.email).toBeDefined();
    expect(res.body.errors.displayOrder).toBeDefined();
  });

  it('returns 400 VALIDATION_FAILED for invalid memberId', async () => {
    for (const id of ['abc', '0', '-3']) {
      const res = await request(app.getHttpServer())
        .put(`/api/admin/team-members/${id}`)
        .set('Authorization', 'Bearer admin')
        .send(valid)
        .expect(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
      await request(app.getHttpServer())
        .delete(`/api/admin/team-members/${id}`)
        .set('Authorization', 'Bearer admin')
        .expect(400);
    }
  });

  it('requires 401 without token and 403 for non-admin on CRUD routes', async () => {
    const cases: Array<[string, string]> = [
      ['get', '/api/admin/team-members'],
      ['post', '/api/admin/team-members'],
      ['put', '/api/admin/team-members/1'],
      ['delete', '/api/admin/team-members/1'],
    ];
    for (const [method, path] of cases) {
      const req = request(app.getHttpServer());
      const call = (req as unknown as Record<string, (p: string) => request.Test>)[method](path);
      await call.expect(401);
      const req2 = request(app.getHttpServer());
      const call2 = (req2 as unknown as Record<string, (p: string) => request.Test>)[method](path)
        .set('Authorization', 'Bearer user');
      await call2.expect(403).expect((res) => expect(res.body.code).toBe('FORBIDDEN'));
    }
  });
});
