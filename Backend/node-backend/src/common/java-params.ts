import { validationError } from './java-validation.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function javaIntParam(
  raw: string,
  method: string,
  field: string,
  min?: number,
): number {
  if (!/^-?\d+$/.test(raw)) {
    throw validationError(`${method}.${field}`, 'must be an integer');
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value)) {
    throw validationError(`${method}.${field}`, 'must be an integer');
  }
  if (min !== undefined && value < min) {
    throw validationError(`${method}.${field}`, `must be greater than or equal to ${min}`);
  }
  return value;
}

export function javaOptionalIntQuery(
  raw: string | undefined,
  method: string,
  field: string,
  min?: number,
): number | undefined {
  if (raw === undefined) return undefined;
  return javaIntParam(raw, method, field, min);
}

export function javaUuidParam(raw: string, _field: string): string {
  if (!UUID_RE.test(raw)) {
    throw validationError(_field, 'must be a UUID');
  }
  return raw.toLowerCase();
}

export function javaRange(
  raw: string | undefined,
  fallback: number,
  method: string,
  field: string,
  min: number,
  max?: number,
): number {
  let value = fallback;
  if (raw !== undefined) {
    if (!/^-?\d+$/.test(raw)) {
      throw validationError(`${method}.${field}`, 'must be an integer');
    }
    value = Number(raw);
    if (!Number.isSafeInteger(value)) {
      throw validationError(`${method}.${field}`, 'must be an integer');
    }
  }
  if (value < min) {
    throw validationError(`${method}.${field}`, `must be greater than or equal to ${min}`);
  }
  if (max !== undefined && value > max) {
    throw validationError(`${method}.${field}`, `must be between ${min} and ${max}`);
  }
  return value;
}
