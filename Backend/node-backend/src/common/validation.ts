import { ValidationPipe } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync, ValidationError } from 'class-validator';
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

export function parsePositiveInt(value: string, field: string): number {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
      [field]: 'must be a positive integer',
    });
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
      [field]: 'must be a positive integer',
    });
  }
  return parsed;
}

export function parseOptionalPositiveQuery(
  value: string | undefined,
  field: string,
): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!/^[1-9]\d*$/.test(value)) {
    throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
      [field]: 'must be greater than or equal to 1',
    });
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
      [field]: 'must be greater than or equal to 1',
    });
  }
  return parsed;
}

export function validateDto<T>(cls: new () => T, plain: unknown): T {
  const instance = plainToInstance(cls, plain as object, {
    enableImplicitConversion: false,
  });
  const errors = validateSync(instance as object, { whitelist: false });
  if (errors.length > 0) {
    throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', flatten(errors));
  }
  return instance;
}

export function parseJsonPart<T>(raw: unknown): T {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new AppException(400, 'INVALID_REQUEST', 'Request body is invalid');
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new AppException(400, 'INVALID_REQUEST', 'Request body is invalid');
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseUuidParam(value: string, field: string): string {
  if (!UUID_RE.test(value)) {
    throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
      [field]: 'must be a valid UUID',
    });
  }
  return value.toLowerCase();
}
