import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard, resolveAccessRule } from './auth.guard.js';
import { JwtVerifier } from './jwt-verifier.js';
import { AuthContext } from './auth.types.js';

function contextFor(
  method: string,
  path: string,
  header?: string,
): ExecutionContext {
  const request = {
    method,
    path,
    headers: header ? { authorization: header } : {},
  };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => undefined,
    getClass: () => undefined,
  } as unknown as ExecutionContext;
}

class FakeVerifier {
  async verify(rawJwt: string): Promise<AuthContext> {
    if (rawJwt === 'admin') {
      return { userId: 'admin-id', roles: ['ADMIN'], accountStatus: 'ACTIVE' };
    }
    if (rawJwt === 'user') {
      return { userId: 'user-id', roles: ['USER'], accountStatus: 'ACTIVE' };
    }
    if (rawJwt === 'new') {
      return { userId: 'new-id', roles: [], accountStatus: 'UNPROVISIONED' };
    }
    throw new Error('bad');
  }
}

describe('AuthGuard', () => {
  const reflector = { getAllAndOverride: () => undefined } as unknown as Reflector;
  const guard = new AuthGuard(new FakeVerifier() as unknown as JwtVerifier, reflector);

  it('allows public team members list without a token', async () => {
    await expect(
      guard.canActivate(contextFor('GET', '/api/team-members')),
    ).resolves.toBe(true);
  });

  it('allows public health and events', async () => {
    await expect(
      guard.canActivate(contextFor('GET', '/api/v1/health')),
    ).resolves.toBe(true);
    await expect(
      guard.canActivate(contextFor('GET', '/api/events/1')),
    ).resolves.toBe(true);
  });

  it('returns 401 without a token on admin team members routes', async () => {
    await expect(
      guard.canActivate(contextFor('GET', '/api/admin/team-members')),
    ).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
  });

  it('returns 403 for USER on admin team members routes and subpaths', async () => {
    for (const [method, path] of [
      ['GET', '/api/admin/team-members'],
      ['POST', '/api/admin/team-members'],
      ['PUT', '/api/admin/team-members/1'],
      ['DELETE', '/api/admin/team-members/1'],
      ['PUT', '/api/admin/team-members/1/image'],
      ['DELETE', '/api/admin/team-members/1/image'],
    ]) {
      await expect(
        guard.canActivate(contextFor(method, path, 'Bearer user')),
      ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    }
  });

  it('allows ADMIN on admin team members routes', async () => {
    await expect(
      guard.canActivate(contextFor('PUT', '/api/admin/team-members/1/image', 'Bearer admin')),
    ).resolves.toBe(true);
  });

  it('allows UNPROVISIONED only on provision endpoint', async () => {
    await expect(
      guard.canActivate(contextFor('POST', '/api/v1/users/me', 'Bearer new')),
    ).resolves.toBe(true);
    await expect(
      guard.canActivate(contextFor('GET', '/api/v1/users/me', 'Bearer new')),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });

  it('requires USER for attendance', async () => {
    await expect(
      guard.canActivate(contextFor('POST', '/api/attendance/scan', 'Bearer admin')),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('maps route rules in Java matcher order', () => {
    expect(resolveAccessRule('GET', '/api/events/1/registrations/me')).toEqual({
      kind: 'roles',
      roles: ['USER', 'ADMIN'],
    });
    expect(resolveAccessRule('GET', '/api/v1/profiles/me')).toEqual({
      kind: 'roles',
      roles: ['USER', 'ADMIN'],
    });
    expect(resolveAccessRule('GET', '/api/v1/admin/profiles/1')).toEqual({
      kind: 'roles',
      roles: ['USER', 'ADMIN'],
    });
  });
});
