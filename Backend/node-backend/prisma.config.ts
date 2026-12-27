import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

const here = path.dirname(fileURLToPath(import.meta.url));

// Load local, uncommitted environment files only when the variables are not already set.
dotenv.config({
  path: [
    path.resolve(here, '../.env.local'),
    path.resolve(here, '../secrets.env'),
    path.resolve(here, '.env.local'),
    path.resolve(here, '.env'),
  ],
  quiet: true,
});

function normalizeDatabaseUrl(value: string): string {
  if (!value) return '';
  const url = new URL(value.replace(/^jdbc:/, ''));
  if (process.env.DATABASE_USERNAME) {
    url.username = process.env.DATABASE_USERNAME;
  }
  if (process.env.DATABASE_PASSWORD) {
    url.password = process.env.DATABASE_PASSWORD;
  }
  if (
    url.searchParams.get('sslmode') === 'require' &&
    !url.searchParams.has('uselibpqcompat')
  ) {
    url.searchParams.set('uselibpqcompat', 'true');
  }
  return url.toString();
}

export default defineConfig({
  schema: path.resolve(here, 'prisma/schema.prisma'),
  datasource: {
    url: normalizeDatabaseUrl(process.env.DATABASE_URL ?? ''),
  },
});
