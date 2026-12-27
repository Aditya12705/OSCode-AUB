import { Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { loadEnv } from '../config/env.js';
import {
  epochMsToWallClock,
  nowLocal,
  wallClockToEpochMs,
} from '../common/datetime.js';
import { attendanceError } from '../common/exceptions.js';

const ISSUER = 'oscode-attendance';
const PERSONAL_ISSUER = 'oscode-personal-attendance';
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AttendanceClaims {
  eventId: number;
  sessionId: string;
  jti: string;
  expiresAt: Date;
}

export interface PersonalAttendanceClaims {
  userId: string;
  issuedAt: Date;
  version: number;
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64url(value: string): Buffer {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded + '='.repeat((4 - (padded.length % 4)) % 4), 'base64');
}

@Injectable()
export class AttendanceTokenService {
  private readonly signingKey: Buffer;

  constructor() {
    loadEnv();
    const configured = process.env.APP_ATTENDANCE_SIGNING_SECRET ?? '';
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(configured) || configured.length === 0) {
      throw new Error('APP_ATTENDANCE_SIGNING_SECRET must be valid Base64');
    }
    const decoded = Buffer.from(configured, 'base64');
    if (decoded.length < 32) {
      throw new Error(
        'APP_ATTENDANCE_SIGNING_SECRET must decode to at least 32 bytes',
      );
    }
    this.signingKey = decoded;
  }

  sign(
    eventId: number,
    sessionId: string,
    jtiValue: string,
    issuedAt: Date,
    expiresAt: Date,
  ): string {
    const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = base64url(
      JSON.stringify({
        iss: ISSUER,
        event_id: eventId,
        session_id: sessionId,
        jti: jtiValue,
        iat: Math.floor(wallClockToEpochMs(issuedAt) / 1000),
        exp: Math.floor(wallClockToEpochMs(expiresAt) / 1000),
      }),
    );
    const signingInput = `${header}.${payload}`;
    const signature = base64url(
      createHmac('sha256', this.signingKey).update(signingInput).digest(),
    );
    return `${signingInput}.${signature}`;
  }

  signPersonal(userId: string, issuedAt: Date, version: number): string {
    const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = base64url(
      JSON.stringify({
        iss: PERSONAL_ISSUER,
        sub: userId,
        iat: Math.floor(wallClockToEpochMs(issuedAt) / 1000),
        ver: version,
      }),
    );
    const signingInput = `${header}.${payload}`;
    const signature = base64url(
      createHmac('sha256', this.signingKey).update(signingInput).digest(),
    );
    return `${signingInput}.${signature}`;
  }

  validatePersonal(jwtValue: string): PersonalAttendanceClaims {
    const invalid = () =>
      attendanceError(400, 'INVALID_PERSONAL_QR', 'Personal QR code is invalid');
    const parts = jwtValue.split('.');
    if (parts.length !== 3) throw invalid();
    let header: { alg?: unknown };
    let payload: Record<string, unknown>;
    try {
      header = JSON.parse(fromBase64url(parts[0]).toString('utf8')) as { alg?: unknown };
      payload = JSON.parse(fromBase64url(parts[1]).toString('utf8')) as Record<string, unknown>;
    } catch {
      throw invalid();
    }
    if (header.alg !== 'HS256') throw invalid();
    const expected = createHmac('sha256', this.signingKey)
      .update(`${parts[0]}.${parts[1]}`)
      .digest();
    let actual: Buffer;
    try {
      actual = fromBase64url(parts[2]);
    } catch {
      throw invalid();
    }
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw invalid();
    if (payload.iss !== PERSONAL_ISSUER) throw invalid();
    if (typeof payload.sub !== 'string' || !UUID_PATTERN.test(payload.sub)) throw invalid();
    if (typeof payload.iat !== 'number' || typeof payload.ver !== 'number') throw invalid();
    return {
      userId: payload.sub,
      issuedAt: epochMsToWallClock(payload.iat * 1000),
      version: payload.ver,
    };
  }

  validate(jwtValue: string): AttendanceClaims {
    const invalid = () =>
      attendanceError(400, 'INVALID_ATTENDANCE_QR', 'QR code is invalid');
    const parts = jwtValue.split('.');
    if (parts.length !== 3) {
      throw invalid();
    }
    let header: { alg?: unknown };
    let payload: Record<string, unknown>;
    try {
      header = JSON.parse(fromBase64url(parts[0]).toString('utf8')) as {
        alg?: unknown;
      };
      payload = JSON.parse(fromBase64url(parts[1]).toString('utf8')) as Record<
        string,
        unknown
      >;
    } catch {
      throw invalid();
    }
    if (header.alg !== 'HS256') {
      throw invalid();
    }
    const expected = createHmac('sha256', this.signingKey)
      .update(`${parts[0]}.${parts[1]}`)
      .digest();
    let actual: Buffer;
    try {
      actual = fromBase64url(parts[2]);
    } catch {
      throw invalid();
    }
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw invalid();
    }
    if (payload.iss !== ISSUER) {
      throw invalid();
    }
    const exp = payload.exp;
    const iat = payload.iat;
    const now = nowLocal();
    if (typeof exp !== 'number' || !Number.isFinite(exp)) {
      throw attendanceError(410, 'ATTENDANCE_QR_EXPIRED', 'QR code has expired');
    }
    const expiresAt = epochMsToWallClock(exp * 1000);
    if (!(now.getTime() < expiresAt.getTime())) {
      throw attendanceError(410, 'ATTENDANCE_QR_EXPIRED', 'QR code has expired');
    }
    if (typeof iat !== 'number' || !Number.isFinite(iat)) {
      throw invalid();
    }
    const issuedAt = epochMsToWallClock(iat * 1000);
    if (issuedAt.getTime() > now.getTime()) {
      throw invalid();
    }
    const eventIdRaw = payload.event_id;
    const sessionIdRaw = payload.session_id;
    const jtiRaw = payload.jti;
    const eventId =
      typeof eventIdRaw === 'number'
        ? eventIdRaw
        : typeof eventIdRaw === 'string'
          ? Number(eventIdRaw)
          : NaN;
    if (
      !Number.isSafeInteger(eventId) ||
      eventId < 1 ||
      typeof sessionIdRaw !== 'string' ||
      !UUID_PATTERN.test(sessionIdRaw) ||
      typeof jtiRaw !== 'string' ||
      !UUID_PATTERN.test(jtiRaw)
    ) {
      throw invalid();
    }
    return {
      eventId,
      sessionId: sessionIdRaw.toLowerCase(),
      jti: jtiRaw.toLowerCase(),
      expiresAt,
    };
  }
}
