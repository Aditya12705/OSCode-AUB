import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { configureApp } from '../dist/common/app.setup.js';

let expressAppPromise;

async function getApp() {
  if (!expressAppPromise) {
    expressAppPromise = (async () => {
      const app = await NestFactory.create(AppModule, { abortOnError: false, logger: ['error', 'warn'] });
      configureApp(app);
      await app.init();
      return app.getHttpAdapter().getInstance();
    })().catch((error) => {
      // Do not cache a failed cold start forever on a warm function instance.
      expressAppPromise = undefined;
      throw error;
    });
  }
  return expressAppPromise;
}

export default async function handler(req, res) {
  // Never report a healthy service when production credentials are absent.
  if (process.env.VERCEL && (!process.env.DATABASE_URL || !process.env.APP_ATTENDANCE_SIGNING_SECRET)) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = 503;
    res.end(JSON.stringify({ status: 'UNAVAILABLE', code: 'SERVICE_NOT_CONFIGURED' }));
    return;
  }
  const app = await getApp();
  return app(req, res);
}
