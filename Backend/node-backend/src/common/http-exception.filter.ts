import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import {
  AppException,
  LegacyApiException,
  RawMessageException,
  SilentAuthException,
} from './exceptions.js';

const REASON_PHRASES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  410: 'Gone',
  413: 'Payload Too Large',
  415: 'Unsupported Media Type',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
};

function problem(
  status: number,
  code: string,
  detail: string,
  errors?: Record<string, string>,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    title: REASON_PHRASES[status] ?? 'Error',
    status,
    detail,
    code,
  };
  if (errors) {
    body.errors = errors;
  }
  return body;
}

@Catch()
export class ProblemDetailExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof SilentAuthException) {
      response.status(401).end();
      return;
    }

    if (exception instanceof AppException) {
      response
        .status(exception.status)
        .json(
          problem(
            exception.status,
            exception.code,
            exception.message,
            exception.errors,
          ),
        );
      return;
    }

    if (exception instanceof RawMessageException) {
      response.status(400).type('text/plain').send(exception.message);
      return;
    }

    if (exception instanceof LegacyApiException) {
      response.status(400).json({ message: exception.message, status: false });
      return;
    }

    const anyException = exception as {
      code?: string;
      status?: number;
      type?: string;
      message?: string;
    };

    if (anyException?.code === 'LIMIT_FILE_SIZE') {
      response
        .status(413)
        .json(
          problem(
            413,
            'PROFILE_IMAGE_TOO_LARGE',
            'Profile image must not exceed 500 KB',
          ),
        );
      return;
    }

    if (anyException?.type === 'entity.parse.failed') {
      response
        .status(400)
        .json(problem(400, 'INVALID_REQUEST', 'Request body is invalid'));
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const detail =
        typeof body === 'object' && body !== null && 'message' in body
          ? String((body as { message: unknown }).message)
          : exception.message;
      if (status === 404) {
        response.status(404).json(problem(404, 'NOT_FOUND', detail));
        return;
      }
      response
        .status(status)
        .json(
          problem(
            status,
            status === 400 ? 'VALIDATION_FAILED' : 'ERROR',
            detail,
          ),
        );
      return;
    }

    this.logger.error('Unexpected request failure', exception as Error);
    response
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(
        problem(
          500,
          'INTERNAL_ERROR',
          'An unexpected error occurred',
        ),
      );
  }
}
