import { AppException } from './exceptions.js';

export function validationError(field: string, message: string): AppException {
  return new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
    [field]: message,
  });
}

export function javaPatternCheck(
  value: string,
  field: string,
  regex: RegExp,
  pattern: string,
): void {
  if (!regex.test(value)) {
    throw validationError(field, `must match "${pattern}"`);
  }
}
