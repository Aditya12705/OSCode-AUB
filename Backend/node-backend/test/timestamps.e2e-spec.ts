import { PrismaService } from '../src/prisma/prisma.service.js';
import { formatLocalDateTime, parseLocalDateTime } from '../src/common/datetime.js';

describe('LocalDateTime database round-trip (e2e)', () => {
  it('round-trips stored timestamp values through the test database', async () => {
    const prisma = new PrismaService();
    await prisma.$connect();
    try {
      const written = parseLocalDateTime('2026-01-15T10:30:05.123');
      const rows = await prisma.$queryRaw<
        { ts: Date; ts6: Date }[]
      >`SELECT ${written}::timestamp AS ts, '2026-01-15 10:30:05.123456'::timestamp AS ts6`;
      expect(formatLocalDateTime(rows[0].ts)).toBe('2026-01-15T10:30:05.123');
      expect(formatLocalDateTime(rows[0].ts6)).toBe('2026-01-15T10:30:05.123');
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);
});
