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
  async uploadEventSpeakerImage(eventId: number, speakerId: number, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(`events/${eventId}/speakers/${speakerId}`, extension, 'spk');
    return { imageKey: key, imageUrl: buildPublicUrl('https://storage.test', 'bucket', key) };
  }
  async deleteEventSpeakerImage(key: string) {
    this.deleted.push(key);
  }
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('Admin event speakers (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const storage = new FakeStorage();
  const suffix = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  let eventId: bigint;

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

    await prisma.auth_users.create({ data: { id: adminId, email: `${adminId}@example.test` } });
    await prisma.public_users.create({
      data: { id: adminId, email: `${adminId}@example.test`, account_status: 'ACTIVE' },
    });
    const event = await prisma.events.create({
      data: {
        title: `Speakers Event ${suffix}`,
        venue: 'Hall',
        start_at: new Date('2030-01-01T10:00:00Z'),
        end_at: new Date('2030-01-01T12:00:00Z'),
        registration_deadline: new Date('2030-01-01T09:00:00Z'),
        status: 'DRAFT',
        created_by: adminId,
      },
    });
    eventId = event.event_id;
  });

  afterAll(async () => {
    await prisma.events.deleteMany({ where: { event_id: eventId } });
    await prisma.public_users.deleteMany({ where: { id: adminId } });
    await prisma.auth_users.deleteMany({ where: { id: adminId } });
    await app.close();
  });

  it('creates, lists and gets speakers with optional image', async () => {
    const created = await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/speakers`)
      .set('Authorization', 'Bearer admin')
      .field('speaker', JSON.stringify({ name: 'Speaker A', designation: 'CTO', organisation: 'Org' }))
      .expect(201);
    expect(created.body).toMatchObject({
      name: 'Speaker A',
      designation: 'CTO',
      organisation: 'Org',
      imageUrl: null,
    });
    const speakerA = created.body.speakerId as number;

    const withImg = await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/speakers`)
      .set('Authorization', 'Bearer admin')
      .field('speaker', JSON.stringify({ name: 'Speaker B' }))
      .attach('image', PNG, { filename: 's.png', contentType: 'image/png' })
      .expect(201);
    expect(withImg.body.imageUrl).toBe(
      `https://storage.test/bucket/events/${eventId}/speakers/${withImg.body.speakerId}/spk.png`,
    );

    const list = await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/speakers`)
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(list.body.map((s: { speakerId: number }) => s.speakerId)).toEqual([
      speakerA,
      withImg.body.speakerId,
    ]);

    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/speakers/${speakerA}`)
      .set('Authorization', 'Bearer admin')
      .expect(200)
      .expect((r) => expect(r.body.name).toBe('Speaker A'));

    const bad = await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/speakers`)
      .set('Authorization', 'Bearer admin')
      .field('speaker', JSON.stringify({ name: '   ' }))
      .expect(400);
    expect(bad.body.code).toBe('VALIDATION_FAILED');
    expect(bad.body.errors.name).toBeDefined();

    await request(app.getHttpServer())
      .get('/api/admin/events/999999999/speakers')
      .set('Authorization', 'Bearer admin')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_FOUND'));
    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/speakers/999999999`)
      .set('Authorization', 'Bearer admin')
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_SPEAKER_NOT_FOUND'));
  });

  it('updates, replaces image, preserves image when omitted, deletes and cleans up', async () => {
    const created = await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/speakers`)
      .set('Authorization', 'Bearer admin')
      .field('speaker', JSON.stringify({ name: 'Speaker C' }))
      .attach('image', PNG, { filename: 's.png', contentType: 'image/png' })
      .expect(201);
    const speakerId = created.body.speakerId as number;
    const firstKey = `events/${eventId}/speakers/${speakerId}/spk.png`;
    expect(storage.deleted).not.toContain(firstKey);

    storage.deleted = [];
    const updated = await request(app.getHttpServer())
      .put(`/api/admin/events/${eventId}/speakers/${speakerId}`)
      .set('Authorization', 'Bearer admin')
      .field('speaker', JSON.stringify({ name: 'Speaker C2', designation: 'VP' }))
      .attach('image', PNG, { filename: 's2.png', contentType: 'image/png' })
      .expect(200);
    expect(updated.body).toMatchObject({ name: 'Speaker C2', designation: 'VP' });
    expect(storage.deleted).toContain(firstKey);

    const preserved = await request(app.getHttpServer())
      .put(`/api/admin/events/${eventId}/speakers/${speakerId}`)
      .set('Authorization', 'Bearer admin')
      .field('speaker', JSON.stringify({ name: 'Speaker C3' }))
      .expect(200);
    expect(preserved.body.imageUrl).toBe(updated.body.imageUrl);

    storage.deleted = [];
    await request(app.getHttpServer())
      .delete(`/api/admin/events/${eventId}/speakers/${speakerId}`)
      .set('Authorization', 'Bearer admin')
      .expect(204);
    expect(storage.deleted).toContain(`events/${eventId}/speakers/${speakerId}/spk.png`);
    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/speakers/${speakerId}`)
      .set('Authorization', 'Bearer admin')
      .expect(404);
  });

  it('validates path ids and enforces ADMIN', async () => {
    for (const path of [
      '/api/admin/events/abc/speakers',
      `/api/admin/events/${eventId}/speakers/abc`,
    ]) {
      await request(app.getHttpServer())
        .get(path)
        .set('Authorization', 'Bearer admin')
        .expect(500)
        .expect((r) => expect(r.body.code).toBe('INTERNAL_ERROR'));
    }
    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/speakers`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/api/admin/events/${eventId}/speakers`)
      .set('Authorization', 'Bearer user')
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/admin/events/${eventId}/speakers`)
      .set('Authorization', 'Bearer user')
      .field('speaker', JSON.stringify({ name: 'X' }))
      .expect(403);
  });
});
