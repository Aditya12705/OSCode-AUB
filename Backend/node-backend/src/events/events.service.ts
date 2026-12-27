import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { eventNotFound, invalidEventQuery } from '../common/exceptions.js';
import {
  EVENT_INCLUDE,
  EventResponse,
  toEventResponse,
} from './event.mapper.js';

const PUBLIC_STATUSES = ['PUBLISHED', 'COMPLETED', 'UPCOMING'];

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublishedEvents(
    page: number,
    size: number,
  ): Promise<PageResponse<EventResponse>> {
    if (page < 0 || size < 1 || size > 100) {
      throw invalidEventQuery(
        'Page must be non-negative and size must be between 1 and 100',
      );
    }
    const where = { status: { in: PUBLIC_STATUSES } };
    const [totalElements, events] = await Promise.all([
      this.prisma.events.count({ where }),
      this.prisma.events.findMany({
        where,
        include: EVENT_INCLUDE,
        orderBy: [{ start_at: 'asc' }, { event_id: 'asc' }],
        skip: page * size,
        take: size,
      }),
    ]);
    const counts = await this.countsByEventIds(
      events.map((event) => event.event_id),
    );
    const content = events.map((event) =>
      toEventResponse(event, counts.get(event.event_id.toString()) ?? 0),
    );
    const totalPages = size > 0 ? Math.ceil(totalElements / size) : 0;
    return {
      content,
      page,
      size,
      totalElements,
      totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    };
  }

  async getPublishedEvent(eventId: number): Promise<EventResponse> {
    const event = await this.prisma.events.findFirst({
      where: { event_id: BigInt(eventId), status: { in: PUBLIC_STATUSES } },
      include: EVENT_INCLUDE,
    });
    if (!event) {
      throw eventNotFound(eventId);
    }
    const count = await this.prisma.event_registrations.count({
      where: { event_id: event.event_id },
    });
    return toEventResponse(event, count);
  }

  async countsByEventIds(ids: bigint[]): Promise<Map<string, number>> {
    if (ids.length === 0) {
      return new Map();
    }
    const rows = await this.prisma.event_registrations.groupBy({
      by: ['event_id'],
      where: { event_id: { in: ids } },
      _count: { _all: true },
    });
    return new Map(
      rows.map((row) => [row.event_id.toString(), row._count._all]),
    );
  }
}
