import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { loadEnv } from '../config/env.js';
import {
  SilentAuthException,
  unauthorized,
} from '../common/exceptions.js';
import { AuthContext } from './auth.types.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class JwtVerifier {
  private readonly issuer: string;
  private readonly audience: string;
  private readonly jwksUri: string;
  private jwks?: ReturnType<typeof createRemoteJWKSet>;

  constructor() {
    loadEnv();
    this.issuer =
      process.env.APP_SECURITY_SUPABASE_ISSUER_URI ??
      process.env.SUPABASE_ISSUER_URI ??
      '';
    this.jwksUri =
      process.env.APP_SECURITY_SUPABASE_JWKS_URI ??
      process.env.SUPABASE_JWKS_URI ??
      '';
    this.audience =
      process.env.APP_SECURITY_SUPABASE_AUDIENCE ??
      process.env.SUPABASE_JWT_AUDIENCE ??
      'authenticated';
  }

  private getJwks(): ReturnType<typeof createRemoteJWKSet> {
    if (!this.jwks) {
      if (!this.jwksUri) {
        throw new Error('Supabase JWKS URI is not configured');
      }
      this.jwks = createRemoteJWKSet(new URL(this.jwksUri));
    }
    return this.jwks;
  }

  async verify(rawJwt: string): Promise<AuthContext> {
    if (!this.issuer || !this.jwksUri) {
      throw unauthorized('UNAUTHORIZED', 'Authentication is required');
    }
    let payload;
    try {
      const result = await jwtVerify(rawJwt, this.getJwks(), {
        issuer: this.issuer,
        audience: this.audience,
        algorithms: ['ES256', 'RS256'],
      });
      payload = result.payload;
    } catch {
      throw unauthorized('UNAUTHORIZED', 'Authentication is required');
    }

    if (typeof payload.exp !== 'number') {
      throw unauthorized('UNAUTHORIZED', 'Authentication is required');
    }

    const subject = payload.sub;
    if (typeof subject !== 'string' || !UUID_PATTERN.test(subject)) {
      throw unauthorized('UNAUTHORIZED', 'Authentication is required');
    }
    const userId = subject.toLowerCase();

    const status = payload['app_account_status'];
    if (status === 'DISABLED') {
      throw new SilentAuthException();
    }
    const email = typeof payload['email'] === 'string' ? payload['email'] : null;
    if (status === 'UNPROVISIONED') {
      return { userId, roles: [], accountStatus: 'UNPROVISIONED', email };
    }
    if (status !== 'ACTIVE') {
      throw new SilentAuthException();
    }

    const rawRoles = payload['app_roles'];
    const roles =
      Array.isArray(rawRoles) && rawRoles.every((role) => typeof role === 'string')
        ? (rawRoles as string[])
        : [];

    return { userId, roles, accountStatus: 'ACTIVE', email };
  }
}
