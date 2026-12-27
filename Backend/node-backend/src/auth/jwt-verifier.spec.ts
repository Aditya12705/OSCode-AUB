import http from 'node:http';
import { AddressInfo } from 'node:net';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { JwtVerifier } from './jwt-verifier.js';
import { SilentAuthException } from '../common/exceptions.js';

const ISSUER = 'https://project.supabase.co/auth/v1';
const AUDIENCE = 'authenticated';
const SUBJECT = 'd2719ac2-36ab-4c12-9644-2e6c09584d3f';

describe('JwtVerifier', () => {
  let server: http.Server;
  let privateKey: CryptoKey;
  let verifier: JwtVerifier;

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    privateKey = pair.privateKey;
    const publicJwk = await exportJWK(pair.publicKey);
    const jwks = JSON.stringify({
      keys: [{ ...publicJwk, kid: 'test-key', alg: 'RS256', use: 'sig' }],
    });
    server = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(jwks);
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as AddressInfo).port;
    process.env.SUPABASE_ISSUER_URI = ISSUER;
    process.env.SUPABASE_JWKS_URI = `http://127.0.0.1:${port}/auth/v1/.well-known/jwks.json`;
    process.env.SUPABASE_JWT_AUDIENCE = AUDIENCE;
    delete process.env.APP_SECURITY_SUPABASE_ISSUER_URI;
    delete process.env.APP_SECURITY_SUPABASE_JWKS_URI;
    delete process.env.APP_SECURITY_SUPABASE_AUDIENCE;
    verifier = new JwtVerifier();
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function sign(
    claims: Record<string, unknown>,
    options: { subject?: string; exp?: number } = {},
  ): Promise<string> {
    const builder = new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setSubject(options.subject ?? SUBJECT)
      .setIssuedAt();
    if (options.exp === undefined) {
      builder.setExpirationTime('5m');
    } else {
      builder.setExpirationTime(options.exp);
    }
    return builder.sign(privateKey);
  }

  it('accepts an ACTIVE token and returns roles from claims', async () => {
    const jwtValue = await sign({
      app_account_status: 'ACTIVE',
      app_roles: ['USER', 'ADMIN'],
      email: 'a@test.dev',
    });
    await expect(verifier.verify(jwtValue)).resolves.toEqual({
      userId: SUBJECT,
      roles: ['USER', 'ADMIN'],
      accountStatus: 'ACTIVE',
      email: 'a@test.dev',
    });
  });

  it('returns UNPROVISIONED for unprovisioned accounts', async () => {
    const jwtValue = await sign({ app_account_status: 'UNPROVISIONED' });
    await expect(verifier.verify(jwtValue)).resolves.toEqual({
      userId: SUBJECT,
      roles: [],
      accountStatus: 'UNPROVISIONED',
      email: null,
    });
  });

  it('rejects disabled, unknown status, missing expiration, and invalid subject', async () => {
    await expect(
      verifier.verify(await sign({ app_account_status: 'DISABLED' })),
    ).rejects.toBeInstanceOf(SilentAuthException);
    await expect(
      verifier.verify(await sign({ app_account_status: 'OTHER' })),
    ).rejects.toBeInstanceOf(SilentAuthException);
    const noExp = await new SignJWT({ app_account_status: 'ACTIVE' })
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setSubject(SUBJECT)
      .sign(privateKey);
    await expect(verifier.verify(noExp)).rejects.toMatchObject({ status: 401 });
    await expect(
      verifier.verify(
        await sign({ app_account_status: 'ACTIVE' }, { subject: 'not-a-uuid' }),
      ),
    ).rejects.toMatchObject({ status: 401 });
  });

  it('rejects wrong audience and malformed tokens', async () => {
    const badAudience = await new SignJWT({ app_account_status: 'ACTIVE' })
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
      .setIssuer(ISSUER)
      .setAudience('other')
      .setSubject(SUBJECT)
      .setExpirationTime('5m')
      .sign(privateKey);
    await expect(verifier.verify(badAudience)).rejects.toMatchObject({ status: 401 });
    await expect(verifier.verify('not-a-jwt')).rejects.toMatchObject({ status: 401 });
  });
});
