import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService, ImageFile } from '../storage/storage.service.js';
import { nowLocal } from '../common/datetime.js';
import {
  RawMessageException,
  eventNotFound,
  invalidEventHost,
  invalidEventQuery,
  invalidEventState,
  userNotFound,
} from '../common/exceptions.js';
import { parseLocalDateTime } from '../common/datetime.js';
import {
  EVENT_INCLUDE,
  EventResponse,
  toEventResponse,
} from '../events/event.mapper.js';
import { EventRequestDto, validateEventDates } from '../events/event-request.dto.js';
import { PageResponse } from '../events/events.service.js';

const SORT_FIELDS: Record<string, string> = {
  eventId: 'event_id',
  title: 'title',
  startAt: 'start_at',
  endAt: 'end_at',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  status: 'status',
};

@Injectable()
export class AdminEventsService {
  private readonly logger = new Logger(AdminEventsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async create(
    adminId: string,
    dto: EventRequestDto,
    banner?: ImageFile,
  ): Promise<EventResponse> {
    validateEventDates(dto);
    const admin = await this.prisma.public_users.findUnique({
      where: { id: adminId },
    });
    if (!admin) {
      throw userNotFound();
    }
    const titleExists = await this.prisma.events.findFirst({
      where: { title: { equals: dto.title, mode: 'insensitive' } },
    });
    if (titleExists) {
      throw new RawMessageException('Event title already exists');
    }
    const hosts = await this.resolveHosts(dto.hostedBy);
    if (dto.status !== 'DRAFT' && dto.status !== 'UPCOMING') {
      throw invalidEventState('New events must have DRAFT or UPCOMING status');
    }
    const start = parseLocalDateTime(dto.startAt);
    const end = parseLocalDateTime(dto.endAt);
    const deadline = parseLocalDateTime(dto.registrationDeadline);
    const now = nowLocal();
    let eventId: bigint;
    try {
      const created = await this.prisma.events.create({
        data: {
          title: dto.title,
          description: dto.description ?? null,
          venue: dto.venue,
          host_description: dto.hostDescription ?? null,
          start_at: start,
          end_at: end,
          registration_deadline: deadline,
          registration_override: dto.registrationOverride === true,
          capacity: dto.capacity ?? null,
          status: dto.status,
          created_by: adminId,
          created_at: now,
          updated_at: now,
          version: 0,
          event_hosts: hosts.length
            ? { create: hosts.map((id) => ({ user_id: id })) }
            : undefined,
        },
      });
      eventId = created.event_id;
    } catch (error) {
      this.mapWriteError(error);
    }
    if (this.hasImage(banner)) {
      await this.attachBanner(eventId, banner as ImageFile);
    }
    return this.getById(Number(eventId));
  }

  async update(
    eventId: number,
    dto: EventRequestDto,
    banner?: ImageFile,
  ): Promise<EventResponse> {
    validateEventDates(dto);
    const existing = await this.findEvent(eventId);
    const registrations = await this.prisma.event_registrations.count({
      where: { event_id: BigInt(eventId) },
    });
    if (dto.capacity !== null && dto.capacity !== undefined && registrations > dto.capacity) {
      throw invalidEventQuery(
        'Event capacity lower than the existing registration size',
      );
    }
    if (existing.status === 'CANCELLED' || existing.status === 'COMPLETED') {
      throw invalidEventState('Cancelled or completed events cannot be updated');
    }
    if (existing.status === 'PUBLISHED') {
      if (!['PUBLISHED', 'COMPLETED', 'CANCELLED'].includes(dto.status)) {
        throw invalidEventState(
          'Published event status can only be changed through lifecycle endpoints',
        );
      }
    } else if (!['DRAFT', 'UPCOMING', 'PUBLISHED'].includes(dto.status)) {
      throw invalidEventState(
        'Event updates can only set DRAFT or UPCOMING or PUBLISHED status',
      );
    }
    // Omitting hostedBy keeps the current hosts, so a published event can be
    // edited without re-sending host UUIDs the API never returns.
    const replaceHosts = dto.hostedBy !== undefined;
    const hosts = replaceHosts ? await this.resolveHosts(dto.hostedBy) : [];
    const start = parseLocalDateTime(dto.startAt);
    const end = parseLocalDateTime(dto.endAt);
    const deadline = parseLocalDateTime(dto.registrationDeadline);
    const now = nowLocal();
    const withBanner = this.hasImage(banner);
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.events.update({
          where: { event_id: BigInt(eventId) },
          data: {
            title: dto.title,
            description: dto.description ?? null,
            venue: dto.venue,
            host_description: dto.hostDescription ?? null,
            start_at: start,
            end_at: end,
            registration_deadline: deadline,
            registration_override: dto.registrationOverride === true,
            capacity: dto.capacity,
            status: dto.status,
            updated_at: now,
            version: withBanner ? undefined : { increment: 1 },
          },
        });
        if (replaceHosts) {
          await tx.event_hosts.deleteMany({
            where: { event_id: BigInt(eventId) },
          });
          if (hosts.length > 0) {
            await tx.event_hosts.createMany({
              data: hosts.map((id) => ({ event_id: BigInt(eventId), user_id: id })),
            });
          }
        }
      });
    } catch (error) {
      this.mapWriteError(error);
    }
    if (this.hasImage(banner)) {
      await this.attachBanner(BigInt(eventId), banner as ImageFile);
    }
    return this.getById(eventId);
  }

  async publish(eventId: number): Promise<EventResponse> {
    const existing = await this.findEvent(eventId);
    if (!['DRAFT', 'UPCOMING'].includes(existing.status)) {
      throw invalidEventState('Only draft or upcoming events can be published');
    }
    await this.prisma.events.update({
      where: { event_id: BigInt(eventId) },
      data: { status: 'PUBLISHED', updated_at: nowLocal(), version: { increment: 1 } },
    });
    return this.getById(eventId);
  }

  async unpublish(eventId: number): Promise<EventResponse> {
    const existing = await this.findEvent(eventId);
    if (existing.status !== 'PUBLISHED') {
      throw invalidEventState('Only published events can be unpublished');
    }
    await this.prisma.events.update({
      where: { event_id: BigInt(eventId) },
      data: { status: 'DRAFT', updated_at: nowLocal(), version: { increment: 1 } },
    });
    return this.getById(eventId);
  }

  async completed(eventId: number): Promise<EventResponse> {
    const existing = await this.findEvent(eventId);
    if (existing.status !== 'PUBLISHED') {
      throw invalidEventState('Only Published events can be completed');
    }
    const now = nowLocal();
    if (existing.registration_deadline.getTime() > now.getTime()) {
      throw invalidEventState('Registration deadline is not over yet');
    }
    if (existing.start_at.getTime() > now.getTime()) {
      throw invalidEventState("Event hasn't started Yet");
    }
    await this.prisma.events.update({
      where: { event_id: BigInt(eventId) },
      data: { status: 'COMPLETED', updated_at: nowLocal(), version: { increment: 1 } },
    });
    return this.getById(eventId);
  }

  async cancel(eventId: number): Promise<EventResponse> {
    const existing = await this.findEvent(eventId);
    if (['CANCELLED', 'COMPLETED'].includes(existing.status)) {
      throw invalidEventState('Cancelled or completed events cannot be cancelled');
    }
    await this.prisma.events.update({
      where: { event_id: BigInt(eventId) },
      data: { status: 'CANCELLED', updated_at: nowLocal(), version: { increment: 1 } },
    });
    return this.getById(eventId);
  }

  async deleteEvent(eventId: number): Promise<void> {
    const existing = await this.findEvent(eventId);
    // Completed events can be deleted too. Registrations, attendance, speakers
    // and hosts are removed with the event through cascading foreign keys.
    const [galleryCount, projectCount] = await Promise.all([
      this.prisma.gallery.count({ where: { event_id: BigInt(eventId) } }),
      this.prisma.projects.count({ where: { event_id: BigInt(eventId) } }),
    ]);
    if (galleryCount > 0 || projectCount > 0) {
      throw invalidEventState(
        'Event cannot be deleted while gallery entries or projects reference it',
      );
    }
    const speakers = await this.prisma.event_speakers.findMany({
      where: { event_id: BigInt(eventId) },
      select: { image_key: true },
    });
    const bannerKey = existing.banner_key;
    await this.prisma.events.delete({ where: { event_id: BigInt(eventId) } });
    if (bannerKey) {
      try {
        await this.storage.deleteEventBanner(bannerKey);
      } catch (error) {
        this.logger.error(
          `Could not delete event banner with key ${bannerKey}`,
          error as Error,
        );
      }
    }
    for (const speaker of speakers) {
      if (speaker.image_key) {
        try {
          await this.storage.deleteEventSpeakerImage(speaker.image_key);
        } catch (error) {
          this.logger.error(
            `Could not delete speaker image with key ${speaker.image_key}`,
            error as Error,
          );
        }
      }
    }
  }

  async getById(eventId: number): Promise<EventResponse> {
    const event = await this.findEvent(eventId);
    const count = await this.prisma.event_registrations.count({
      where: { event_id: BigInt(eventId) },
    });
    const full = await this.prisma.events.findUnique({
      where: { event_id: event.event_id },
      include: EVENT_INCLUDE,
    });
    if (!full) {
      throw eventNotFound(eventId);
    }
    return toEventResponse(full, count);
  }

  async list(
    page: number,
    size: number,
    sortBy: string,
    sortOrder: string,
    status?: string,
  ): Promise<PageResponse<EventResponse>> {
    if (page < 0 || size < 1 || size > 100) {
      throw invalidEventQuery(
        'Page must be non-negative and size must be between 1 and 100',
      );
    }
    const sortField = SORT_FIELDS[sortBy];
    if (!sortField) {
      throw invalidEventQuery('Unsupported event sort field');
    }
    if (!/^(ASC|DESC)$/i.test(sortOrder)) {
      throw invalidEventQuery('Sort order must be ASC or DESC');
    }
    const direction = sortOrder.toUpperCase() === 'DESC' ? 'desc' : 'asc';
    const orderBy: Array<Record<string, string>> = [{ [sortField]: direction }];
    if (sortBy !== 'eventId') {
      orderBy.push({ event_id: direction });
    }
    const where = status ? { status } : undefined;
    const [totalElements, events] = await Promise.all([
      this.prisma.events.count({ where }),
      this.prisma.events.findMany({
        where,
        include: EVENT_INCLUDE,
        orderBy,
        skip: page * size,
        take: size,
      }),
    ]);
    const ids = events.map((event) => event.event_id);
    const counts = new Map<string, number>();
    if (ids.length > 0) {
      const rows = await this.prisma.event_registrations.groupBy({
        by: ['event_id'],
        where: { event_id: { in: ids } },
        _count: { _all: true },
      });
      for (const row of rows) {
        counts.set(row.event_id.toString(), row._count._all);
      }
    }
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

  private async findEvent(eventId: number) {
    const event = await this.prisma.events.findUnique({
      where: { event_id: BigInt(eventId) },
    });
    if (!event) {
      throw eventNotFound(eventId);
    }
    return event;
  }

  private async resolveHosts(hostIds?: string[]): Promise<string[]> {
    if (!hostIds || hostIds.length === 0) {
      return [];
    }
    const distinct = Array.from(new Set(hostIds));
    if (distinct.length !== hostIds.length) {
      throw invalidEventHost('hostedBy must not contain duplicate user IDs');
    }
    const users = await this.prisma.public_users.findMany({
      where: { id: { in: distinct } },
    });
    if (users.length !== distinct.length) {
      throw invalidEventHost('Every hostedBy ID must reference an existing user');
    }
    return distinct;
  }

  private hasImage(file?: ImageFile): boolean {
    return Boolean(file && file.size > 0 && file.buffer.length > 0);
  }

  private async attachBanner(
    eventId: bigint,
    file: ImageFile,
  ): Promise<void> {
    const existing = await this.prisma.events.findUnique({
      where: { event_id: eventId },
    });
    if (!existing) {
      throw eventNotFound(Number(eventId));
    }
    const uploaded = await this.storage.uploadEventBanner(Number(eventId), file);
    const oldKey = existing.banner_key;
    try {
      await this.prisma.events.update({
        where: { event_id: eventId },
        data: {
          banner_key: uploaded.imageKey,
          banner_url: uploaded.imageUrl,
          updated_at: nowLocal(),
          version: { increment: 1 },
        },
      });
      if (oldKey) {
        try {
          await this.storage.deleteEventBanner(oldKey);
        } catch (error) {
          this.logger.error(
            `Could not delete replaced event banner with key ${oldKey}`,
            error as Error,
          );
        }
      }
    } catch (error) {
      try {
        await this.storage.deleteEventBanner(uploaded.imageKey);
      } catch {
        // ignore cleanup failure
      }
      throw error;
    }
  }

  private mapWriteError(error: unknown): never {
    const code = (error as { code?: string } | null)?.code;
    if (code === 'P2002' || code === 'P2003' || code === 'P2014') {
      throw invalidEventState('Event data violates a database constraint');
    }
    throw error;
  }
}
