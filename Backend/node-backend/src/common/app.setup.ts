import { json } from 'express';
import { INestApplication } from '@nestjs/common';
import { ProblemDetailExceptionFilter } from './http-exception.filter.js';
import { createValidationPipe } from './validation.pipe.js';
import { configureCors } from './cors.js';

export function configureApp(app: INestApplication): void {
  configureCors(app);
  app.use('/api/admin/quizzes', json({ limit: '3mb' }));
  app.useGlobalFilters(new ProblemDetailExceptionFilter());
  app.useGlobalPipes(createValidationPipe());
}
