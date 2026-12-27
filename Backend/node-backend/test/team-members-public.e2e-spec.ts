import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('GET /api/team-members (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdIds: bigint[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const now = new Date('2026-03-12T10:30:00.000Z');
    for (const [name, order] of [
      ['Second Member', -991000],
      ['First Member', -992000],
    ] as const) {
      const row = await prisma.team_members.create({
        data: {
          name,
          position: 'Engineer',
          department: 'Engineering',
          display_order: order,
          created_at: now,
          updated_at: now,
          image_key: 'team-members/1/secret.jpg',
          image_url: 'https://storage.test/team-members/1/x.jpg',
        },
      });
      createdIds.push(row.id);
    }
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.team_members.deleteMany({
        where: { id: { in: createdIds } },
      });
    }
    await app.close();
  });

  it('returns team members publicly ordered by displayOrder then id', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/team-members')
      .expect(200);
    const all = response.body as Array<Record<string, unknown>>;
    const body = all.filter((item) =>
      ['First Member', 'Second Member'].includes(String(item.name)),
    );
    const names = body.map((item) => item.name);
    expect(names).toEqual(['First Member', 'Second Member']);
    const member = body[0];
    expect(member).toMatchObject({
      name: 'First Member',
      position: 'Engineer',
      department: 'Engineering',
      displayOrder: -992000,
      createdAt: '2026-03-12T10:30:00',
    });
    expect(member).not.toHaveProperty('imageKey');
    expect(member).not.toHaveProperty('image_key');
  });
});
