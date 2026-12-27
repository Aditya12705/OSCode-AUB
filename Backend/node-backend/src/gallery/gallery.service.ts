import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService, ImageFile } from '../storage/storage.service.js';
import { nowLocal } from '../common/datetime.js';
import {
  AppException,
  badRequest,
  notFound,
} from '../common/exceptions.js';
import { PageResponse } from '../events/events.service.js';
import { GALLERY_INCLUDE, GalleryResponse, toGalleryResponse } from './gallery.mapper.js';
import { GalleryRequestDto } from './gallery.dto.js';

const galleryNotFound = (id: number) =>
  notFound('GALLERY_NOT_FOUND', `Gallery entry not found: ${id}`);
const invalidGalleryRequest = (message: string) =>
  badRequest('INVALID_GALLERY_REQUEST', message);

@Injectable()
export class GalleryService {
  private readonly logger = new Logger(GalleryService.name);
  constructor(private readonly prisma: PrismaService, private readonly storage: StorageService) {}

  async list(page: number, size: number, eventId?: number): Promise<PageResponse<GalleryResponse>> {
    if (page < 0 || size < 1 || size > 100) {
      throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
        ...(page < 0 ? { page: 'must be greater than or equal to 0' } : {}),
        ...(size < 1 || size > 100 ? { size: 'must be between 1 and 100' } : {}),
      });
    }
    const where = eventId === undefined ? undefined : { event_id: BigInt(eventId) };
    const [totalElements, rows] = await Promise.all([
      this.prisma.gallery.count({ where }),
      this.prisma.gallery.findMany({
        where,
        include: GALLERY_INCLUDE,
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        skip: page * size,
        take: size,
      }),
    ]);
    const totalPages = Math.ceil(totalElements / size);
    return {
      content: rows.map(toGalleryResponse),
      page, size, totalElements, totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    };
  }

  async create(adminId: string, dto: GalleryRequestDto): Promise<GalleryResponse> {
    const user = await this.prisma.public_users.findUnique({ where: { id: adminId } });
    if (!user) throw notFound('USER_NOT_FOUND', 'Application user was not found');
    await this.ensureEventExists(dto.eventId);
    const now = nowLocal();
    const row = await this.prisma.gallery.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        event_id: BigInt(dto.eventId),
        uploaded_by: adminId,
        created_at: now,
        updated_at: now,
      },
      include: GALLERY_INCLUDE,
    });
    return toGalleryResponse(row);
  }

  async update(id: number, dto: GalleryRequestDto): Promise<GalleryResponse> {
    await this.findOrThrow(id);
    await this.ensureEventExists(dto.eventId);
    try {
      const row = await this.prisma.gallery.update({
        where: { id: BigInt(id) },
        data: {
          title: dto.title,
          description: dto.description ?? null,
          event_id: BigInt(dto.eventId),
          updated_at: nowLocal(),
        },
        include: GALLERY_INCLUDE,
      });
      return toGalleryResponse(row);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'P2003') throw invalidGalleryRequest('Invalid event reference');
      throw error;
    }
  }

  async delete(id: number): Promise<void> {
    const existing = await this.findOrThrow(id);
    await this.prisma.gallery.delete({ where: { id: existing.id } });
    if (existing.image_key) {
      try { await this.storage.deleteGalleryImage(existing.image_key); } catch (e) {
        this.logger.error(`Could not delete gallery image with key ${existing.image_key}`, e as Error);
      }
    }
  }

  async uploadImage(id: number, file: ImageFile | undefined): Promise<GalleryResponse> {
    const existing = await this.findOrThrow(id);
    const uploaded = await this.storage.uploadGalleryImage(id, file as ImageFile);
    const oldKey = existing.image_key;
    try {
      const row = await this.prisma.gallery.update({
        where: { id: existing.id },
        data: { image_key: uploaded.imageKey, image_url: uploaded.imageUrl, updated_at: nowLocal() },
        include: GALLERY_INCLUDE,
      });
      if (oldKey) {
        try { await this.storage.deleteGalleryImage(oldKey); } catch (e) {
          this.logger.error(`Could not delete replaced gallery image with key ${oldKey}`, e as Error);
        }
      }
      return toGalleryResponse(row);
    } catch (error) {
      try { await this.storage.deleteGalleryImage(uploaded.imageKey); } catch { /* ignore */ }
      throw error;
    }
  }

  async removeImage(id: number): Promise<void> {
    const existing = await this.findOrThrow(id);
    if (!existing.image_key) return;
    const oldKey = existing.image_key;
    await this.prisma.gallery.update({
      where: { id: existing.id },
      data: { image_key: null, image_url: null, updated_at: nowLocal() },
    });
    try { await this.storage.deleteGalleryImage(oldKey); } catch (e) {
      this.logger.error(`Could not delete gallery image with key ${oldKey}`, e as Error);
    }
  }

  private async findOrThrow(id: number) {
    const row = await this.prisma.gallery.findUnique({ where: { id: BigInt(id) } });
    if (!row) throw galleryNotFound(id);
    return row;
  }

  private async ensureEventExists(eventId: number) {
    const event = await this.prisma.events.findUnique({ where: { event_id: BigInt(eventId) } });
    if (!event) throw notFound('EVENT_NOT_FOUND', `Event not found: ${eventId}`);
  }
}
