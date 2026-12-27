import { ArgumentsHost } from '@nestjs/common';
import { IsNotEmpty } from 'class-validator';
import { ProblemDetailExceptionFilter } from './http-exception.filter.js';
import {
  AppException,
  RawMessageException,
  SilentAuthException,
} from './exceptions.js';
import { createValidationPipe } from './validation.pipe.js';

type JsonResponse = {
  statusCode: number;
  body?: Record<string, unknown>;
  text?: string;
  contentType?: string;
  ended?: boolean;
};

function fakeHost(): { host: ArgumentsHost; result: JsonResponse } {
  const result: JsonResponse = { statusCode: 0 };
  const response = {
    status(code: number) {
      result.statusCode = code;
      return this;
    },
    json(body: Record<string, unknown>) {
      result.body = body;
      return this;
    },
    type(value: string) {
      result.contentType = value;
      return this;
    },
    send(body: string) {
      result.text = body;
      return this;
    },
    end() {
      result.ended = true;
      return this;
    },
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;
  return { host, result };
}

describe('ProblemDetailExceptionFilter', () => {
  const filter = new ProblemDetailExceptionFilter();

  it('formats AppException as ProblemDetail with code and errors', () => {
    const { host, result } = fakeHost();
    filter.catch(
      new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
        name: 'name should not be empty',
      }),
      host,
    );
    expect(result.statusCode).toBe(400);
    expect(result.body).toEqual({
      title: 'Bad Request',
      status: 400,
      detail: 'Request validation failed',
      code: 'VALIDATION_FAILED',
      errors: { name: 'name should not be empty' },
    });
  });

  it('returns an empty 401 body for SilentAuthException', () => {
    const { host, result } = fakeHost();
    filter.catch(new SilentAuthException(), host);
    expect(result.statusCode).toBe(401);
    expect(result.body).toBeUndefined();
    expect(result.ended).toBe(true);
  });

  it('formats IllegalArgumentException equivalent as text', () => {
    const { host, result } = fakeHost();
    filter.catch(new RawMessageException('Event title already exists'), host);
    expect(result.statusCode).toBe(400);
    expect(result.text).toBe('Event title already exists');
  });

  it('formats unexpected exceptions as 500 INTERNAL_ERROR', () => {
    const { host, result } = fakeHost();
    filter.catch(new Error('boom'), host);
    expect(result.statusCode).toBe(500);
    expect(result.body?.code).toBe('INTERNAL_ERROR');
    expect(result.body?.detail).toBe('An unexpected error occurred');
  });
});

describe('createValidationPipe', () => {
  it('maps validation failures to VALIDATION_FAILED errors', async () => {
    const pipe = createValidationPipe();
    class Dto {
      @IsNotEmpty()
      name!: string;
    }
    await expect(
      pipe.transform({}, { type: 'body', metatype: Dto }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_FAILED',
    });
  });
});
