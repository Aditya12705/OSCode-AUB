import { PrismaService } from '../src/prisma/prisma.service.js';

describe('PrismaService (integration)', () => {
  it('connects to the configured test database and reads the schema', async () => {
    const prisma = new PrismaService();
    await prisma.$connect();
    try {
      const rows = await prisma.$queryRaw<{ one: number }[]>`SELECT 1 AS one`;
      expect(Number(rows[0].one)).toBe(1);

      const tables = await prisma.$queryRaw<{ count: bigint }[]>`
        SELECT count(*)::bigint AS count
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'events'
      `;
      expect(Number(tables[0].count)).toBe(1);
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);
});
