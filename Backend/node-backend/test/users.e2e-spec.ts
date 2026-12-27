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
    const [kind, id, email] = rawJwt.split('|');
    if (kind === 'new') {
      return {
        userId: id,
        roles: [],
        accountStatus: 'UNPROVISIONED',
        email: email ?? null,
      };
    }
    if (kind === 'active') {
      return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    if (kind === 'admin') {
      return { userId: id, roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    throw new Error('invalid');
  }
}

describe('Users /me (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const authUserIds: string[] = [];
  const userIds: string[] = [];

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
    if (userIds.length > 0) {
      await prisma.public_users.deleteMany({ where: { id: { in: userIds } } });
    }
    if (authUserIds.length > 0) {
      await prisma.auth_users.deleteMany({ where: { id: { in: authUserIds } } });
    }
    await app.close();
  });

  async function insertAuthUser(id: string, email: string) {
    await prisma.auth_users.create({ data: { id, email } });
    authUserIds.push(id);
  }

  it('provisions a new user with 201 then returns 200 on repeat', async () => {
    const id = randomUUID();
    const email = `new-${id.slice(0, 8)}@example.test`;
    await insertAuthUser(id, email);
    userIds.push(id);
    const token = `Bearer new|${id}|${email}`;

    const created = await request(app.getHttpServer())
      .post('/api/v1/users/me')
      .set('Authorization', token)
      .expect(201);
    expect(created.body).toMatchObject({
      id,
      email,
      accountStatus: 'ACTIVE',
      roles: ['USER'],
    });

    const second = await request(app.getHttpServer())
      .post('/api/v1/users/me')
      .set('Authorization', token)
      .expect(200);
    expect(second.body.id).toBe(id);

    const fetched = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer active|${id}`)
      .expect(200);
    expect(fetched.body.email).toBe(email);
  });

  it('rejects provisioning with invalid JWT email claims (401 INVALID_TOKEN_CLAIMS)', async () => {
    const id = randomUUID();
    const res = await request(app.getHttpServer())
      .post('/api/v1/users/me')
      .set('Authorization', `Bearer new|${id}|not-an-email`)
      .expect(401);
    expect(res.body.code).toBe('INVALID_TOKEN_CLAIMS');
  });

  it('gets current user roles sorted and returns 404 when missing', async () => {
    const id = randomUUID();
    await insertAuthUser(id, `${id}@example.test`);
    userIds.push(id);
    const roles = await prisma.roles.findMany({
      where: { role_name: { in: ['USER', 'ADMIN'] } },
    });
    await prisma.public_users.create({
      data: {
        id,
        email: `${id}@example.test`,
        account_status: 'ACTIVE',
        users_roles: {
          create: roles.map((role) => ({ role_id: role.role_id })),
        },
      },
    });
    const res = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer active|${id}`)
      .expect(200);
    expect(res.body.roles).toEqual(['ADMIN', 'USER']);

    await expect(
      request(app.getHttpServer())
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer active|${randomUUID()}`)
        .expect(404)
        .then((r) => expect(r.body.code).toBe('USER_NOT_FOUND')),
    ).resolves.toBeUndefined();
  });

  it('reproduces the DISABLED account 500 quirk and auth failures', async () => {
    const id = randomUUID();
    await insertAuthUser(id, `${id}@example.test`);
    userIds.push(id);
    await prisma.public_users.create({
      data: { id, email: `${id}@example.test`, account_status: 'DISABLED' },
    });
    const res = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer active|${id}`)
      .expect(500);
    expect(res.body.code).toBe('INTERNAL_ERROR');

    await request(app.getHttpServer()).get('/api/v1/users/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer new|${randomUUID()}|x@example.test`)
      .expect(403);
  });
});
