import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService, ImageFile } from '../storage/storage.service.js';
import { nowLocal } from '../common/datetime.js';
import { AppException, badRequest, notFound } from '../common/exceptions.js';
import { PageResponse } from '../events/events.service.js';
import { PROJECT_INCLUDE, ProjectResponse, toProjectResponse } from './project.mapper.js';
import { ProjectRequestDto } from './project.dto.js';

const projectNotFound = (id: number) => notFound('PROJECT_NOT_FOUND', `Project not found: ${id}`);
const invalidProjectRequest = (message: string) => badRequest('INVALID_PROJECT_REQUEST', message);

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);
  constructor(private readonly prisma: PrismaService, private readonly storage: StorageService) {}

  async list(page: number, size: number, eventId?: number): Promise<PageResponse<ProjectResponse>> {
    if (page < 0 || size < 1 || size > 100) {
      throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
        ...(page < 0 ? { page: 'must be greater than or equal to 0' } : {}),
        ...(size < 1 || size > 100 ? { size: 'must be between 1 and 100' } : {}),
      });
    }
    const where = eventId === undefined ? undefined : { event_id: BigInt(eventId) };
    const [totalElements, rows] = await Promise.all([
      this.prisma.projects.count({ where }),
      this.prisma.projects.findMany({
        where,
        include: PROJECT_INCLUDE,
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        skip: page * size,
        take: size,
      }),
    ]);
    const totalPages = Math.ceil(totalElements / size);
    return {
      content: rows.map(toProjectResponse),
      page, size, totalElements, totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    };
  }

  async create(adminId: string, dto: ProjectRequestDto): Promise<ProjectResponse> {
    const admin = await this.prisma.public_users.findUnique({ where: { id: adminId } });
    if (!admin) throw notFound('USER_NOT_FOUND', 'Application user was not found');
    await this.ensureEventExists(dto.eventId);
    const technologies = this.normalizeTechnologies(dto.technologies);
    const builtBy = await this.resolveBuiltBy(dto.builtBy);
    const now = nowLocal();
    const row = await this.prisma.projects.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        github_url: dto.githubUrl ?? null,
        live_demo_url: dto.liveDemoUrl ?? null,
        event_id: BigInt(dto.eventId),
        created_by: adminId,
        created_at: now,
        updated_at: now,
        version: 0,
        project_technologies: technologies.length
          ? { create: technologies.map((technology, index) => ({ technology_order: index, technology })) }
          : undefined,
        project_students: builtBy.length
          ? { create: builtBy.map((user_id) => ({ user_id })) }
          : undefined,
      },
      include: PROJECT_INCLUDE,
    });
    return toProjectResponse(row);
  }

  async update(id: number, dto: ProjectRequestDto): Promise<ProjectResponse> {
    await this.findOrThrow(id);
    await this.ensureEventExists(dto.eventId);
    const technologies = this.normalizeTechnologies(dto.technologies);
    const builtBy = await this.resolveBuiltBy(dto.builtBy);
    await this.prisma.$transaction(async (tx) => {
      await tx.projects.update({
        where: { id: BigInt(id) },
        data: {
          title: dto.title,
          description: dto.description ?? null,
          github_url: dto.githubUrl ?? null,
          live_demo_url: dto.liveDemoUrl ?? null,
          event_id: BigInt(dto.eventId),
          updated_at: nowLocal(),
          version: { increment: 1 },
        },
      });
      await tx.project_technologies.deleteMany({ where: { project_id: BigInt(id) } });
      await tx.project_students.deleteMany({ where: { project_id: BigInt(id) } });
      if (technologies.length) {
        await tx.project_technologies.createMany({
          data: technologies.map((technology, index) => ({ project_id: BigInt(id), technology_order: index, technology })),
        });
      }
      if (builtBy.length) {
        await tx.project_students.createMany({
          data: builtBy.map((user_id) => ({ project_id: BigInt(id), user_id })),
        });
      }
    });
    const row = await this.prisma.projects.findUniqueOrThrow({ where: { id: BigInt(id) }, include: PROJECT_INCLUDE });
    return toProjectResponse(row);
  }

  async delete(id: number): Promise<void> {
    const existing = await this.findOrThrow(id);
    await this.prisma.projects.delete({ where: { id: existing.id } });
    if (existing.image_key) {
      try { await this.storage.deleteProjectImage(existing.image_key); } catch (e) {
        this.logger.error(`Could not delete project image with key ${existing.image_key}`, e as Error);
      }
    }
  }

  async uploadImage(id: number, file: ImageFile | undefined): Promise<ProjectResponse> {
    const existing = await this.findOrThrow(id);
    const uploaded = await this.storage.uploadProjectImage(id, file as ImageFile);
    const oldKey = existing.image_key;
    try {
      await this.prisma.projects.update({
        where: { id: existing.id },
        data: { image_key: uploaded.imageKey, image_url: uploaded.imageUrl, updated_at: nowLocal(), version: { increment: 1 } },
      });
      if (oldKey) {
        try { await this.storage.deleteProjectImage(oldKey); } catch (e) {
          this.logger.error(`Could not delete replaced project image with key ${oldKey}`, e as Error);
        }
      }
      const row = await this.prisma.projects.findUniqueOrThrow({ where: { id: existing.id }, include: PROJECT_INCLUDE });
      return toProjectResponse(row);
    } catch (error) {
      try { await this.storage.deleteProjectImage(uploaded.imageKey); } catch { /* ignore */ }
      throw error;
    }
  }

  async removeImage(id: number): Promise<void> {
    const existing = await this.findOrThrow(id);
    if (!existing.image_key) return;
    const oldKey = existing.image_key;
    await this.prisma.projects.update({
      where: { id: existing.id },
      data: { image_key: null, image_url: null, updated_at: nowLocal(), version: { increment: 1 } },
    });
    try { await this.storage.deleteProjectImage(oldKey); } catch (e) {
      this.logger.error(`Could not delete project image with key ${oldKey}`, e as Error);
    }
  }

  private async findOrThrow(id: number) {
    const row = await this.prisma.projects.findUnique({ where: { id: BigInt(id) } });
    if (!row) throw projectNotFound(id);
    return row;
  }

  private async ensureEventExists(eventId: number) {
    const event = await this.prisma.events.findUnique({ where: { event_id: BigInt(eventId) } });
    if (!event) throw notFound('EVENT_NOT_FOUND', `Event not found: ${eventId}`);
  }

  private normalizeTechnologies(value: string[] | null | undefined): string[] {
    if (value === null || value === undefined) return [];
    const trimmed = value.map((item) => item.trim());
    if (trimmed.some((item) => item.length === 0)) {
      throw invalidProjectRequest('technologies must not contain blank values');
    }
    if (trimmed.some((item) => item.length > 100)) {
      throw invalidProjectRequest('Each technology must be at most 100 characters');
    }
    return trimmed;
  }

  private async resolveBuiltBy(value: string[] | null | undefined): Promise<string[]> {
    if (value === null || value === undefined) return [];
    const ids = value.map((id) => id.toLowerCase());
    const distinct = Array.from(new Set(ids));
    if (distinct.length !== ids.length) {
      throw invalidProjectRequest('builtBy must not contain duplicate user IDs');
    }
    if (distinct.length > 100) {
      throw invalidProjectRequest('builtBy can contain at most 100 users');
    }
    if (distinct.length === 0) return [];
    const users = await this.prisma.public_users.findMany({ where: { id: { in: distinct } } });
    if (users.length !== distinct.length) {
      throw invalidProjectRequest('Every builtBy ID must reference an existing user');
    }
    return distinct;
  }
}
