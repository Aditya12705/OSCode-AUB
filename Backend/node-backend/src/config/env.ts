import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));

/**
 * Loads local, uncommitted environment files. Existing environment variables win.
 * Covers the repo-level .env.local / secrets.env used for the test project.
 */
export function loadEnv(): void {
  dotenv.config({
    path: [
      path.resolve(here, '../../../.env.local'),
      path.resolve(here, '../../../secrets.env'),
      path.resolve(here, '../../.env.local'),
      path.resolve(here, '../../.env'),
    ],
    quiet: true,
  });
}

/**
 * The Java deployment configuration uses JDBC URLs (jdbc:postgresql://...).
 * Prisma/pg need a plain PostgreSQL connection string.
 */
export function normalizeDatabaseUrl(
  value: string,
  username?: string,
  dbPassword?: string,
): string {
  const url = new URL(value.replace(/^jdbc:/, ''));
  if (username) {
    url.username = username;
  }
  if (dbPassword) {
    url.password = dbPassword;
  }
  if (
    url.searchParams.get('sslmode') === 'require' &&
    !url.searchParams.has('uselibpqcompat')
  ) {
    url.searchParams.set('uselibpqcompat', 'true');
  }
  return url.toString();
}
