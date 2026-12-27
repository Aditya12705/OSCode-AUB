import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { profileImageStorageFailed } from '../src/common/exceptions.js';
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
    if (rawJwt === 'admin') {
      return { userId: 'admin-id', roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    if (rawJwt === 'user') {
      return { userId: 'user-id', roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    throw new Error('invalid');
  }
}

class FakeStorage {
  deleted: string[] = [];
  uploadFail = false;
  deleteFail = false;

  async uploadTeamMemberImage(memberId: number, file: ImageFile) {
    if (this.uploadFail) {
      throw profileImageStorageFailed();
    }
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(
      `team-members/${memberId}`,
      extension,
      'fake-uuid',
    );
    return {
      imageKey: key,
      imageUrl: buildPublicUrl('https://storage.test', 'bucket', key),
    };
  }

  async deleteTeamMemberImage(key: string) {
    if (this.deleteFail) {
      throw new Error('storage delete failed');
    }
    this.deleted.push(key);
  }
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('Admin team member images (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const storage = new FakeStorage();
  const createdIds: bigint[] = [];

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
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.team_members.deleteMany({
        where: { id: { in: createdIds } },
      });
    }
    await app.close();
  });

  async function createMember(): Promise<number> {
    const member = await prisma.team_members.create({
      data: {
        name: 'Image Member',
        position: 'Dev',
        department: 'Eng',
        display_order: 99,
        created_at: new Date('2020-01-01T00:00:00Z'),
        updated_at: new Date('2020-01-01T00:00:00Z'),
      },
    });
    createdIds.push(member.id);
    return Number(member.id);
  }

  it('uploads, replaces, and removes an image updating updatedAt', async () => {
    const id = await createMember();
    const first = await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(200);
    expect(first.body.imageUrl).toBe(
      `https://storage.test/bucket/team-members/${id}/fake-uuid.png`,
    );
    expect(first.body.updatedAt).not.toBe('2020-01-01T00:00:00');
    let row = await prisma.team_members.findUnique({
      where: { id: BigInt(id) },
    });
    expect(row?.image_key).toBe(`team-members/${id}/fake-uuid.png`);
    const createdUpdatedAt = first.body.updatedAt as string;

    // Replace: previous object is deleted after the DB update.
    storage.deleted = [];
    await new Promise((resolve) => setTimeout(resolve, 5));
    const replaced = await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .attach('image', PNG, { filename: 'b.png', contentType: 'image/png' })
      .expect(200);
    expect(storage.deleted).toEqual([`team-members/${id}/fake-uuid.png`]);
    expect(replaced.body.updatedAt).not.toBe(createdUpdatedAt);

    // Removal clears DB fields and deletes the object.
    storage.deleted = [];
    await request(app.getHttpServer())
      .delete(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .expect(204);
    row = await prisma.team_members.findUnique({ where: { id: BigInt(id) } });
    expect(row?.image_key).toBeNull();
    expect(row?.image_url).toBeNull();
    expect(storage.deleted).toEqual([`team-members/${id}/fake-uuid.png`]);

    // Removing when no image succeeds without changing anything.
    const before = row?.updated_at.toISOString();
    storage.deleted = [];
    await request(app.getHttpServer())
      .delete(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .expect(204);
    row = await prisma.team_members.findUnique({ where: { id: BigInt(id) } });
    expect(row?.updated_at.toISOString()).toBe(before);
    expect(storage.deleted).toEqual([]);
  });

  it('rejects missing, invalid and oversized images', async () => {
    const id = await createMember();
    await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .expect(400)
      .expect((res) => expect(res.body.code).toBe('INVALID_PROFILE_IMAGE'));
    await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .attach('image', Buffer.from('not png'), {
        filename: 'a.png',
        contentType: 'image/png',
      })
      .expect(400)
      .expect((res) => expect(res.body.code).toBe('INVALID_PROFILE_IMAGE'));
    const big = Buffer.concat([PNG, Buffer.alloc(500 * 1024)]);
    await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .attach('image', big, { filename: 'big.png', contentType: 'image/png' })
      .expect(413)
      .expect((res) => expect(res.body.code).toBe('INVALID_PROFILE_IMAGE'));
  });

  it('returns 404 for a missing member and handles storage failures', async () => {
    await request(app.getHttpServer())
      .put('/api/admin/team-members/999999999/image')
      .set('Authorization', 'Bearer admin')
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(404)
      .expect((res) => expect(res.body.code).toBe('TEAM_MEMBER_NOT_FOUND'));

    const id = await createMember();
    storage.uploadFail = true;
    await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(502)
      .expect((res) => expect(res.body.code).toBe('PROFILE_IMAGE_STORAGE_FAILED'));
    storage.uploadFail = false;

    // A failed old-image delete after success still returns success.
    storage.deleteFail = true;
    await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer admin')
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(200);
    storage.deleteFail = false;
  });

  it('requires 401/403 and validates memberId on image routes', async () => {
    const id = await createMember();
    await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .expect(401);
    await request(app.getHttpServer())
      .delete(`/api/admin/team-members/${id}/image`)
      .expect(401);
    await request(app.getHttpServer())
      .put(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer user')
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN'));
    await request(app.getHttpServer())
      .delete(`/api/admin/team-members/${id}/image`)
      .set('Authorization', 'Bearer user')
      .expect(403);
    for (const method of ['put', 'delete'] as const) {
      await request(app.getHttpServer())
        [method](`/api/admin/team-members/abc/image`)
        .set('Authorization', 'Bearer admin')
        .expect(400)
        .expect((res) => expect(res.body.code).toBe('VALIDATION_FAILED'));
    }
  });
});
