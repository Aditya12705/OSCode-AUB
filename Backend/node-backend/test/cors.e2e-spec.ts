import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/app.setup.js';
import { parseCorsOrigins } from '../src/common/cors.js';

describe('CORS (e2e)', () => {
  let app: INestApplication;
  const previous = process.env.CORS_ORIGINS;

  beforeAll(async () => {
    process.env.CORS_ORIGINS = 'http://localhost:3000, http://127.0.0.1:3000';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    process.env.CORS_ORIGINS = previous;
    await app.close();
  });

  it('parses comma-separated origins and rejects wildcards', () => {
    expect(parseCorsOrigins('http://localhost:3000, https://app.test')).toEqual([
      'http://localhost:3000',
      'https://app.test',
    ]);
    expect(parseCorsOrigins('*')).toEqual([]);
    expect(parseCorsOrigins('http://localhost:3000, *')).toEqual([
      'http://localhost:3000',
    ]);
    expect(parseCorsOrigins(undefined)).toEqual([]);
  });

  it('allows configured origins on preflight before auth', async () => {
    const res = await request(app.getHttpServer())
      .options('/api/admin/users')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'Authorization, Content-Type')
      .expect(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(res.headers['access-control-allow-headers']).toMatch(/Authorization/i);
    expect(res.headers['access-control-allow-headers']).toMatch(/Content-Type/i);
  });

  it('adds CORS headers on normal requests and rejects unknown origins', async () => {
    const allowed = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('Origin', 'http://127.0.0.1:3000')
      .expect(200);
    expect(allowed.headers['access-control-allow-origin']).toBe('http://127.0.0.1:3000');

    const disallowed = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('Origin', 'http://evil.example')
      .expect(200);
    expect(disallowed.headers['access-control-allow-origin']).toBeUndefined();
  });
});
