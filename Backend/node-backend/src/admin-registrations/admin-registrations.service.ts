import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { formatLocalDateTime } from '../common/datetime.js';
import {
  eventNotFound,
  eventRegistrationNotFound,
  invalidEventQuery,
} from '../common/exceptions.js';
import { PageResponse } from '../events/events.service.js';

export interface AdminEventRegistrationResponse {
  registrationId: number;
  eventId: number;
  eventTitle: string;
  eventVenue: string;
  eventStartAt: string;
  userId: string;
  userEmail: string;
  registeredAt: string;
  status: string;
}

const SORT_FIELDS: Record<string, string> = {
  registrationId: 'registration_id',
  registeredAt: 'registered_at',
  status: 'status',
};

interface RegistrationWithRelations {
  registration_id: bigint;
  event_id: bigint;
  user_id: string;
  registered_at: Date;
  status: string;
  events: { title: string; venue: string; start_at: Date };
  users: { email: string };
}

function toResponse(row: RegistrationWithRelations): AdminEventRegistrationResponse {
  return {
    registrationId: Number(row.registration_id),
    eventId: Number(row.event_id),
    eventTitle: row.events.title,
    eventVenue: row.events.venue,
    eventStartAt: formatLocalDateTime(row.events.start_at),
    userId: row.user_id,
    userEmail: row.users.email,
    registeredAt: formatLocalDateTime(row.registered_at),
    status: row.status,
  };
}

@Injectable()
export class AdminRegistrationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForEvent(
    eventId: number,
    page: number,
    size: number,
    sortBy: string,
    sortOrder: string,
  ): Promise<PageResponse<AdminEventRegistrationResponse>> {
    const exists = await this.prisma.events.findUnique({
      where: { event_id: BigInt(eventId) },
    });
    if (!exists) {
      throw eventNotFound(eventId);
    }
    const { orderBy } = this.buildOrder(sortBy, sortOrder);
    const where = { event_id: BigInt(eventId) };
    return this.page(where, page, size, orderBy);
  }

  async list(
    eventId: number | undefined,
    status: string | undefined,
    page: number,
    size: number,
    sortBy: string,
    sortOrder: string,
  ): Promise<PageResponse<AdminEventRegistrationResponse>> {
    if (eventId !== undefined && eventId < 1) {
      throw invalidEventQuery('Event ID must be positive');
    }
    const { orderBy } = this.buildOrder(sortBy, sortOrder);
    const where: Record<string, unknown> = {};
    if (eventId !== undefined) where.event_id = BigInt(eventId);
    if (status !== undefined) where.status = status;
    return this.page(where, page, size, orderBy);
  }

  async get(registrationId: number): Promise<AdminEventRegistrationResponse> {
    return toResponse(await this.findRegistration(registrationId));
  }

  async delete(registrationId: number): Promise<void> {
    const found = await this.findRegistration(registrationId);
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT event_id FROM public.events WHERE event_id = ${found.event_id} FOR UPDATE`;
      const event = await tx.events.findUnique({
        where: { event_id: found.event_id },
      });
      if (!event) {
        throw eventNotFound(Number(found.event_id));
      }
      const stillThere = await tx.event_registrations.findUnique({
        where: { registration_id: found.registration_id },
      });
      if (!stillThere) {
        throw eventRegistrationNotFound();
      }
      await tx.event_registrations.delete({
        where: { registration_id: found.registration_id },
      });
    });
  }

  private async findRegistration(registrationId: number) {
    const registration = await this.prisma.event_registrations.findUnique({
      where: { registration_id: BigInt(registrationId) },
      include: { events: true, users: true },
    });
    if (!registration) {
      throw eventRegistrationNotFound();
    }
    return registration;
  }

  private buildOrder(sortBy: string, sortOrder: string) {
    if (!SORT_FIELDS[sortBy]) {
      throw invalidEventQuery('Unsupported registration sort field');
    }
    if (!/^(ASC|DESC)$/i.test(sortOrder)) {
      throw invalidEventQuery('Sort order must be ASC or DESC');
    }
    const direction = sortOrder.toUpperCase() === 'DESC' ? 'desc' : 'asc';
    const orderBy: Array<Record<string, string>> = [
      { [SORT_FIELDS[sortBy]]: direction },
    ];
    if (sortBy !== 'registrationId') {
      orderBy.push({ registration_id: direction });
    }
    return { orderBy };
  }

  private async page(
    where: Record<string, unknown>,
    page: number,
    size: number,
    orderBy: Array<Record<string, string>>,
  ): Promise<PageResponse<AdminEventRegistrationResponse>> {
    if (page < 0 || size < 1 || size > 100) {
      throw invalidEventQuery(
        'Page must be non-negative and size must be between 1 and 100',
      );
    }
    const [totalElements, rows] = await Promise.all([
      this.prisma.event_registrations.count({ where }),
      this.prisma.event_registrations.findMany({
        where,
        include: { events: true, users: true },
        orderBy,
        skip: page * size,
        take: size,
      }),
    ]);
    const totalPages = size > 0 ? Math.ceil(totalElements / size) : 0;
    return {
      content: rows.map((row) => toResponse(row as RegistrationWithRelations)),
      page,
      size,
      totalElements,
      totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    };
  }
}
