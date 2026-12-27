import { randomUUID } from 'node:crypto';
import { AttendanceTokenService } from './attendance-token.service.js';
import { nowLocal } from '../common/datetime.js';

process.env.APP_ATTENDANCE_SIGNING_SECRET = Buffer.alloc(32, 7).toString('base64');

describe('AttendanceTokenService', () => {
  const service = new AttendanceTokenService();
  const eventId = 42;
  const sessionId = randomUUID();
  const jti = randomUUID();

  it('signs and validates an HS256 attendance token', () => {
    const issued = nowLocal();
    const expires = new Date(issued.getTime() + 12_000);
    const jwtValue = service.sign(eventId, sessionId, jti, issued, expires);
    const claims = service.validate(jwtValue);
    const truncatedExpires = new Date(
      Math.floor(expires.getTime() / 1000) * 1000,
    );
    expect(claims).toEqual({
      eventId,
      sessionId,
      jti,
      expiresAt: truncatedExpires,
    });
  });

  it('rejects expired tokens with 410', () => {
    const issued = new Date(nowLocal().getTime() - 30_000);
    const expires = new Date(issued.getTime() + 12_000);
    const jwtValue = service.sign(eventId, sessionId, jti, issued, expires);
    expect(() => service.validate(jwtValue)).toThrow(
      expect.objectContaining({ status: 410, code: 'ATTENDANCE_QR_EXPIRED' }),
    );
  });

  it('rejects tampered tokens, wrong algorithm and future iat', () => {
    const issued = nowLocal();
    const expires = new Date(issued.getTime() + 12_000);
    const jwtValue = service.sign(eventId, sessionId, jti, issued, expires);
    const parts = jwtValue.split('.');
    const tampered = `${parts[0]}.${parts[1]}.AAAA`;
    expect(() => service.validate(tampered)).toThrow(
      expect.objectContaining({ status: 400, code: 'INVALID_ATTENDANCE_QR' }),
    );
    const header = Buffer.from(JSON.stringify({ alg: 'none' })).toString(
      'base64url',
    );
    expect(() => service.validate(`${header}.${parts[1]}.${parts[2]}`)).toThrow(
      expect.objectContaining({ status: 400 }),
    );
    const future = new Date(nowLocal().getTime() + 60_000);
    const futureJwt = service.sign(
      eventId,
      sessionId,
      jti,
      future,
      new Date(future.getTime() + 12_000),
    );
    expect(() => service.validate(futureJwt)).toThrow(
      expect.objectContaining({ status: 400, code: 'INVALID_ATTENDANCE_QR' }),
    );
    expect(() => service.validate('not-a-jwt')).toThrow(
      expect.objectContaining({ status: 400 }),
    );
  });
});
