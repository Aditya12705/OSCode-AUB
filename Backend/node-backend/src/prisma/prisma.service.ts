import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { loadEnv, normalizeDatabaseUrl } from '../config/env.js';

function resolvePoolMax(): number {
  // Serverless instances scale horizontally; keep one connection per warm
  // function by default and let Supabase's transaction pooler multiplex.
  const fallback = process.env.VERCEL ? 1 : 5;
  const parsed = Number.parseInt(
    process.env.DB_POOL_MAX ?? String(fallback),
    10,
  );
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    loadEnv();
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set');
    }
    super({
      adapter: new PrismaPg({
        connectionString: normalizeDatabaseUrl(
          connectionString,
          process.env.DATABASE_USERNAME,
          process.env.DATABASE_PASSWORD,
        ),
        // Keep per-instance pools small; Supabase's pooler has a client cap.
        max: resolvePoolMax(),
        idleTimeoutMillis: 5000,
        connectionTimeoutMillis: 10000,
        allowExitOnIdle: true,
      }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
