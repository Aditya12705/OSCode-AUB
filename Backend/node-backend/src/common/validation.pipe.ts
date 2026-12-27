import { ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { AppException } from './exceptions.js';

function flatten(
  errors: ValidationError[],
  prefix = '',
  out: Record<string, string> = {},
): Record<string, string> {
  for (const error of errors) {
    const path = prefix ? `${prefix}.${error.property}` : error.property;
    if (error.constraints) {
      const messages = Object.values(error.constraints);
      if (messages.length > 0 && !(path in out)) {
        out[path] = messages[0];
      }
    }
    if (error.children && error.children.length > 0) {
      flatten(error.children, path, out);
    }
  }
  return out;
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    transform: true,
    whitelist: false,
    forbidNonWhitelisted: false,
    exceptionFactory: (errors: ValidationError[]) =>
      new AppException(
        400,
        'VALIDATION_FAILED',
        'Request validation failed',
        flatten(errors),
      ),
  });
}
