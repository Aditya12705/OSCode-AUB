import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AppException, SilentAuthException } from '../common/exceptions.js';
import { AuthContext } from './auth.types.js';
import { JwtVerifier } from './jwt-verifier.js';
import { ROLES_KEY } from './decorators.js';

type AccessRule =
  | { kind: 'public' }
  | { kind: 'roles'; roles: string[] };

const USER_ADMIN = ['USER', 'ADMIN'];

export function resolveAccessRule(method: string, rawPath: string): AccessRule {
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;

  if (method === 'GET' && (path === '/api/quiz/live' || path.startsWith('/api/quiz/round/'))) return { kind: 'public' };
  if (path === '/api/admin/quizzes' || path.startsWith('/api/admin/quizzes/')) return { kind: 'roles', roles: ['ADMIN'] };
  if (method === 'POST' && path === '/api/attendance/claim') return { kind: 'public' };
  if (method === 'GET' && path === '/api/v1/health') {
    return { kind: 'public' };
  }
  if (/^\/api\/events\/[^/]+\/registrations(\/.*)?$/.test(path)) {
    return { kind: 'roles', roles: USER_ADMIN };
  }
  if (method === 'GET' && (path === '/api/events' || path.startsWith('/api/events/'))) {
    return { kind: 'public' };
  }
  if (method === 'GET' && path === '/api/team-members') {
    return { kind: 'public' };
  }
  if (
    method === 'GET' &&
    (path === '/api/gallery' ||
      path.startsWith('/api/gallery/event/') ||
      path === '/api/projects' ||
      path.startsWith('/api/projects/event/'))
  ) {
    return { kind: 'public' };
  }

  const isPath = (base: string) => path === base || path.startsWith(`${base}/`);

  if (isPath('/api/admin/users')) {
    return { kind: 'roles', roles: ['ADMIN'] };
  }
  if (isPath('/api/admin/events')) {
    return { kind: 'roles', roles: ['ADMIN'] };
  }
  if (path.startsWith('/api/attendance/')) {
    return { kind: 'roles', roles: ['USER'] };
  }
  if (isPath('/api/admin/registrations')) {
    return { kind: 'roles', roles: ['ADMIN'] };
  }
  if (isPath('/api/admin/team-members')) {
    return { kind: 'roles', roles: ['ADMIN'] };
  }
  if (isPath('/api/admin/gallery') || isPath('/api/admin/projects')) {
    return { kind: 'roles', roles: ['ADMIN'] };
  }
  if (isPath('/api/admin/metrics')) {
    return { kind: 'roles', roles: ['ADMIN'] };
  }
  if (path === '/api/v1/profiles') {
    return { kind: 'roles', roles: ['USER'] };
  }
  if (path === '/api/v1/admin/profiles') {
    return { kind: 'roles', roles: ['ADMIN'] };
  }
  if (path === '/api/v1/academic-options') {
    return { kind: 'roles', roles: ['USER'] };
  }
  if (method === 'POST' && path === '/api/v1/users/me') {
    return { kind: 'roles', roles: ['UNPROVISIONED', 'USER', 'ADMIN'] };
  }
  return { kind: 'roles', roles: USER_ADMIN };
}

function effectiveRoles(auth: AuthContext): string[] {
  return auth.accountStatus === 'UNPROVISIONED' ? ['UNPROVISIONED'] : auth.roles;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly verifier: JwtVerifier,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request & { auth?: AuthContext }>();

    const rule = resolveAccessRule(request.method, request.path);
    const metadataRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (rule.kind === 'public' && !metadataRoles) {
      return true;
    }

    const headerValue = request.headers.authorization;
    if (!headerValue || !headerValue.startsWith('Bearer ')) {
      throw new AppException(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const jwtValue = headerValue.slice(7).trim();
    if (!jwtValue) {
      throw new AppException(401, 'UNAUTHORIZED', 'Authentication is required');
    }

    let auth: AuthContext;
    try {
      auth = await this.verifier.verify(jwtValue);
    } catch (error) {
      if (error instanceof SilentAuthException) {
        throw error;
      }
      throw new AppException(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    request.auth = auth;
    const granted = effectiveRoles(auth);
    const hasRole = (roles: string[]) => roles.some((role) => granted.includes(role));

    if (rule.kind === 'roles' && !hasRole(rule.roles)) {
      throw new AppException(403, 'FORBIDDEN', 'Access is denied');
    }
    if (metadataRoles && !hasRole(metadataRoles)) {
      throw new AppException(403, 'FORBIDDEN', 'Access is denied');
    }
    return true;
  }
}
