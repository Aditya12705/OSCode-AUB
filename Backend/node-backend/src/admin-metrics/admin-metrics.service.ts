import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface AdminMetricsResponse {
  events: number;
  members: number;
  registrations: number;
  checkIns: number;
}

@Injectable()
export class AdminMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMetrics(): Promise<AdminMetricsResponse> {
    const [events, members, registrations, checkIns] = await Promise.all([
      this.prisma.events.count(),
      this.prisma.public_users.count({ where: { account_status: 'ACTIVE' } }),
      this.prisma.event_registrations.count({
        where: { status: { not: 'CANCELLED' } },
      }),
      this.prisma.attendances.count(),
    ]);
    return { events, members, registrations, checkIns };
  }
}
