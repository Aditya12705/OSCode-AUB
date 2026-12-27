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
    if (kind === 'admin') return { userId: id, roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    if (kind === 'user') return { userId: id, roles: ['USER'], accountStatus: 'ACTIVE' };
    throw new Error('invalid');
  }
}

class FakeStorage {
  deleted: string[] = [];
  private result(prefix: string, file: ImageFile) {
    const { extension } = validateImageFile(file);
    const key = buildObjectKey(prefix, extension, 'img');
    return { imageKey: key, imageUrl: buildPublicUrl('https://storage.test', 'bucket', key) };
  }
  async uploadGalleryImage(id: number, file: ImageFile) { return this.result(`gallery/${id}`, file); }
  async deleteGalleryImage(key: string) { this.deleted.push(key); }
  async uploadProjectImage(id: number, file: ImageFile) { return this.result(`projects/${id}`, file); }
  async deleteProjectImage(key: string) { this.deleted.push(key); }
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('Gallery and Projects APIs (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const storage = new FakeStorage();
  const adminId = randomUUID();
  const studentId = randomUUID();
  const ids = [adminId, studentId];
  let eventId: bigint;
  let galleryId: number;
  let projectId: number;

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

    for (const id of ids) {
      await prisma.auth_users.create({ data: { id, email: `${id}@gp.test` } });
      await prisma.public_users.create({ data: { id, email: `${id}@gp.test`, account_status: 'ACTIVE' } });
    }
    const department = await prisma.departments.findFirstOrThrow({
      where: { specializations: { some: {} } },
      include: { specializations: { take: 1 } },
    });
    const year = await prisma.academic_years.findFirstOrThrow();
    await prisma.profiles.create({
      data: {
        id: studentId, full_name: 'Project Student', enrollment_number: `GP-${studentId.slice(0, 8)}`,
        phone_number: '+919876543210', course_id: department.course_id,
        department_id: department.department_id,
        specialization_id: department.specializations[0].specialization_id,
        academic_year_id: year.academic_year_id,
      },
    });
    const event = await prisma.events.create({
      data: {
        title: `GP Event ${randomUUID().slice(0, 8)}`, venue: 'Hall',
        start_at: new Date('2030-06-01T10:00:00Z'), end_at: new Date('2030-06-01T12:00:00Z'),
        registration_deadline: new Date('2030-06-01T09:00:00Z'), status: 'PUBLISHED', created_by: adminId,
      },
    });
    eventId = event.event_id;
  });

  afterAll(async () => {
    await prisma.projects.deleteMany({ where: { event_id: eventId } });
    await prisma.gallery.deleteMany({ where: { event_id: eventId } });
    await prisma.events.deleteMany({ where: { event_id: eventId } });
    await prisma.profiles.deleteMany({ where: { id: studentId } });
    await prisma.public_users.deleteMany({ where: { id: { in: ids } } });
    await prisma.auth_users.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  it('serves public gallery and projects with pagination', async () => {
    const g = await request(app.getHttpServer()).get('/api/gallery?page=0&size=20').expect(200);
    expect(Array.isArray(g.body.content)).toBe(true);
    await request(app.getHttpServer()).get('/api/gallery?page=abc').expect(400);
    await request(app.getHttpServer()).get('/api/gallery?page=-1').expect(400);
    const ge = await request(app.getHttpServer()).get('/api/gallery/event/999999').expect(200);
    expect(ge.body.content).toEqual([]);

    await request(app.getHttpServer()).get('/api/projects?page=0&size=20').expect(200);
    await request(app.getHttpServer()).get('/api/projects?page=-1').expect(400);
    const pe = await request(app.getHttpServer()).get('/api/projects/event/999999').expect(200);
    expect(pe.body.content).toEqual([]);
  });

  it('manages gallery entries and images with ADMIN', async () => {
    await request(app.getHttpServer()).get('/api/admin/gallery').expect(401);
    await request(app.getHttpServer()).get('/api/admin/gallery').set('Authorization', `Bearer user|${studentId}`).expect(403);
    await request(app.getHttpServer())
      .post('/api/admin/gallery')
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: '   ', description: 'x', eventId: Number(eventId) })
      .expect(400)
      .expect((r) => expect(r.body.code).toBe('VALIDATION_FAILED'));
    await request(app.getHttpServer())
      .post('/api/admin/gallery')
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: 'No Event', eventId: 999999 })
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('EVENT_NOT_FOUND'));

    const created = await request(app.getHttpServer())
      .post('/api/admin/gallery')
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: 'Showcase', description: 'Highlights', eventId: Number(eventId) })
      .expect(201);
    galleryId = created.body.id;
    expect(created.body).toMatchObject({
      title: 'Showcase', description: 'Highlights', imageUrl: null,
      eventId: Number(eventId), eventName: expect.stringContaining('GP Event'),
      uploadedBy: { id: adminId, name: null },
    });
    expect(created.body).not.toHaveProperty('imageKey');

    const byEvent = await request(app.getHttpServer()).get(`/api/gallery/event/${eventId}`).expect(200);
    expect(byEvent.body.content.some((r: { id: number }) => r.id === galleryId)).toBe(true);

    await request(app.getHttpServer())
      .put(`/api/admin/gallery/${galleryId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: 'Showcase 2', eventId: Number(eventId) })
      .expect(200)
      .expect((r) => expect(r.body.title).toBe('Showcase 2'));
    await request(app.getHttpServer())
      .put('/api/admin/gallery/999999')
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: 'Missing', eventId: Number(eventId) })
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('GALLERY_NOT_FOUND'));

    const uploaded = await request(app.getHttpServer())
      .post(`/api/admin/gallery/${galleryId}/image`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .attach('image', PNG, { filename: 'g.png', contentType: 'image/png' })
      .expect(200);
    expect(uploaded.body.imageUrl).toBe(`https://storage.test/bucket/gallery/${galleryId}/img.png`);
    await request(app.getHttpServer())
      .delete(`/api/admin/gallery/${galleryId}/image`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(204);
    expect(storage.deleted).toContain(`gallery/${galleryId}/img.png`);

    await request(app.getHttpServer())
      .delete(`/api/admin/gallery/${galleryId}`)
      .set('Authorization', `Bearer user|${studentId}`)
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/api/admin/gallery/${galleryId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(204);
    await request(app.getHttpServer())
      .delete(`/api/admin/gallery/${galleryId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(404);
  });

  it('manages projects and images, validating builtBy and technologies', async () => {
    await request(app.getHttpServer()).get('/api/admin/projects').expect(401);
    await request(app.getHttpServer()).get('/api/admin/projects').set('Authorization', `Bearer user|${studentId}`).expect(403);

    const badUsers = await request(app.getHttpServer())
      .post('/api/admin/projects')
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: 'Bad', eventId: Number(eventId), builtBy: [studentId, studentId] })
      .expect(400);
    expect(badUsers.body.code).toBe('INVALID_PROJECT_REQUEST');

    const missingUser = await request(app.getHttpServer())
      .post('/api/admin/projects')
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: 'Bad', eventId: Number(eventId), builtBy: [randomUUID()] })
      .expect(400);
    expect(missingUser.body.code).toBe('INVALID_PROJECT_REQUEST');

    const created = await request(app.getHttpServer())
      .post('/api/admin/projects')
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({
        title: 'Campus Connect', description: 'Platform',
        githubUrl: 'https://github.com/oscode/campus', liveDemoUrl: 'https://demo.test',
        technologies: ['Java', 'PostgreSQL'], eventId: Number(eventId), builtBy: [studentId],
      })
      .expect(201);
    projectId = created.body.id;
    expect(created.body).toMatchObject({
      title: 'Campus Connect', description: 'Platform',
      githubUrl: 'https://github.com/oscode/campus', liveDemoUrl: 'https://demo.test',
      technologies: ['Java', 'PostgreSQL'], eventId: Number(eventId),
      builtBy: [{ id: studentId, name: 'Project Student' }],
      createdBy: { id: adminId, name: null }, imageUrl: null,
    });
    expect(created.body).not.toHaveProperty('imageKey');

    await request(app.getHttpServer())
      .put(`/api/admin/projects/${projectId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: 'Campus Connect v2', eventId: Number(eventId), technologies: null, builtBy: null })
      .expect(200)
      .expect((r) => {
        expect(r.body.title).toBe('Campus Connect v2');
        expect(r.body.technologies).toEqual([]);
        expect(r.body.builtBy).toEqual([]);
      });

    const uploaded = await request(app.getHttpServer())
      .post(`/api/admin/projects/${projectId}/image`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .attach('image', PNG, { filename: 'p.png', contentType: 'image/png' })
      .expect(200);
    expect(uploaded.body.imageUrl).toBe(`https://storage.test/bucket/projects/${projectId}/img.png`);
    await request(app.getHttpServer())
      .delete(`/api/admin/projects/${projectId}/image`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(204);

    await request(app.getHttpServer())
      .put('/api/admin/projects/999999')
      .set('Authorization', `Bearer admin|${adminId}`)
      .send({ title: 'Missing', eventId: Number(eventId) })
      .expect(404)
      .expect((r) => expect(r.body.code).toBe('PROJECT_NOT_FOUND'));

    // Event referenced by a project cannot be deleted: clear 409, not 500.
    await request(app.getHttpServer())
      .delete(`/api/admin/events/${eventId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(409)
      .expect((r) => expect(r.body.code).toBe('INVALID_EVENT_STATE'));

    await request(app.getHttpServer())
      .delete(`/api/admin/projects/${projectId}`)
      .set('Authorization', `Bearer user|${studentId}`)
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/api/admin/projects/${projectId}`)
      .set('Authorization', `Bearer admin|${adminId}`)
      .expect(204);
  });
});
