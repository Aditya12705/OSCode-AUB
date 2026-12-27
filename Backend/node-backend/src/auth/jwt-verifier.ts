import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { PrismaService } from '../prisma/prisma.service.js';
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

  constructor(private readonly prisma: PrismaService) {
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

    // Supabase's default tokens do not contain OSCode roles. Recheck membership
    // on every protected request so role removals and suspensions apply immediately.
    const email = typeof payload.email === 'string' ? payload.email : null;
    const [account] = await this.prisma.$queryRaw<
      { account_status: string; roles: string[] }[]
    >`
      SELECT u.account_status,
        ARRAY(SELECT r.role_name::text FROM public.users_roles ur
              JOIN public.roles r ON r.role_id = ur.role_id
              WHERE ur.user_id = u.id ORDER BY r.role_id) AS roles
      FROM public.users u WHERE u.id = ${userId}::uuid
    `;
    if (!account) {
      return { userId, roles: [], accountStatus: 'UNPROVISIONED', email };
    }
    if (account.account_status !== 'ACTIVE') throw new SilentAuthException();
    return { userId, roles: account.roles, accountStatus: 'ACTIVE', email };
  }
}
