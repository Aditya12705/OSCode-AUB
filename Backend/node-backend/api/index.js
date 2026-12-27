import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { configureApp } from '../dist/common/app.setup.js';

let expressAppPromise;

async function getApp() {
  if (!expressAppPromise) {
    expressAppPromise = (async () => {
      const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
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
  const app = await getApp();
  return app(req, res);
}
