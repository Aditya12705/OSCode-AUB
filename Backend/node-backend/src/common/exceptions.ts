import { HttpStatus } from '@nestjs/common';

export class AppException extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly errors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppException';
  }
}

export class SilentAuthException extends Error {
  constructor() {
    super('Authentication failed');
    this.name = 'SilentAuthException';
  }
}

export class RawMessageException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RawMessageException';
  }
}

export class LegacyApiException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LegacyApiException';
  }
}

export const badRequest = (code: string, message: string) =>
  new AppException(HttpStatus.BAD_REQUEST, code, message);
export const unauthorized = (code: string, message: string) =>
  new AppException(HttpStatus.UNAUTHORIZED, code, message);
export const forbidden = (code: string, message: string) =>
  new AppException(HttpStatus.FORBIDDEN, code, message);
export const notFound = (code: string, message: string) =>
  new AppException(HttpStatus.NOT_FOUND, code, message);
export const conflict = (code: string, message: string) =>
  new AppException(HttpStatus.CONFLICT, code, message);

export const invalidRequest = () =>
  badRequest('INVALID_REQUEST', 'Request body is invalid');
export const validationFailed = (message = 'Request validation failed') =>
  new AppException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', message);
export const invalidProfileInput = (message: string) =>
  badRequest('INVALID_PROFILE_INPUT', message);
export const invalidEventQuery = (message: string) =>
  badRequest('INVALID_EVENT_QUERY', message);
export const invalidEventHost = (message: string) =>
  badRequest('INVALID_EVENT_HOST', message);
export const invalidEventState = (message: string) =>
  conflict('INVALID_EVENT_STATE', message);
export const eventNotFound = (eventId: number | bigint) =>
  notFound('EVENT_NOT_FOUND', `Event not found: ${eventId}`);
export const eventRegistrationNotFound = () =>
  notFound('EVENT_REGISTRATION_NOT_FOUND', 'Event registration not found');
export const eventRegistrationConflict = (message: string) =>
  conflict('EVENT_REGISTRATION_CONFLICT', message);
export const eventSpeakerNotFound = (speakerId: number | bigint) =>
  notFound('EVENT_SPEAKER_NOT_FOUND', `Event speaker not found: ${speakerId}`);
export const userNotFound = (message = 'Application user was not found') =>
  notFound('USER_NOT_FOUND', message);
export const userRoleNotFound = () =>
  notFound('USER_ROLE_NOT_FOUND', 'The role is not assigned to this user');
export const profileNotFoundForUser = (userId: string) =>
  notFound('PROFILE_NOT_FOUND', `Profile not found for user ${userId}`);
export const profileNotFoundForEnrollment = (enrollmentNumber: string) =>
  notFound(
    'PROFILE_NOT_FOUND',
    `Profile not found for enrollment number ${enrollmentNumber}`,
  );
export const profileConflict = (message: string) =>
  conflict('PROFILE_CONFLICT', message);
export const teamMemberNotFound = (memberId: number) =>
  notFound('TEAM_MEMBER_NOT_FOUND', `Team member not found: ${memberId}`);

export const attendanceError = (status: number, code: string, message: string) =>
  new AppException(status, code, message);

export const invalidProfileImage = (message: string) =>
  new AppException(HttpStatus.BAD_REQUEST, 'INVALID_PROFILE_IMAGE', message);
export const profileImageTooLarge = () =>
  new AppException(
    HttpStatus.PAYLOAD_TOO_LARGE,
    'INVALID_PROFILE_IMAGE',
    'Profile image must not exceed 500 KB',
  );
export const maxUploadSizeExceeded = () =>
  new AppException(
    HttpStatus.PAYLOAD_TOO_LARGE,
    'PROFILE_IMAGE_TOO_LARGE',
    'Profile image must not exceed 500 KB',
  );
export const profileImageStorageFailed = () =>
  new AppException(
    HttpStatus.BAD_GATEWAY,
    'PROFILE_IMAGE_STORAGE_FAILED',
    'Profile image storage operation failed',
  );
export const concurrentModification = () =>
  conflict(
    'CONCURRENT_MODIFICATION',
    'The record was modified by another request',
  );
export const invalidJwtClaims = () =>
  new AppException(
    HttpStatus.UNAUTHORIZED,
    'INVALID_TOKEN_CLAIMS',
    'Required JWT claims are missing or invalid',
  );
export const invalidProfileQuery = (message: string) => invalidProfileInput(message);
