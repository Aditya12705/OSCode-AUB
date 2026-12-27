import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  ImageFile,
  StorageService,
} from '../storage/storage.service.js';
import {
  profileImageStorageFailed,
} from '../common/exceptions.js';
import { nowLocal } from '../common/datetime.js';
import { teamMemberNotFound } from '../common/exceptions.js';
import { TeamMemberRequestDto } from './team-member.dto.js';
import {
  TeamMemberResponse,
  toTeamMemberResponse,
} from './team-member.mapper.js';

@Injectable()
export class TeamMembersService {
  private readonly logger = new Logger(TeamMembersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async listAll(): Promise<TeamMemberResponse[]> {
    const members = await this.prisma.team_members.findMany({
      orderBy: [{ display_order: 'asc' }, { id: 'asc' }],
    });
    return members.map(toTeamMemberResponse);
  }

  async create(dto: TeamMemberRequestDto): Promise<TeamMemberResponse> {
    const now = nowLocal();
    const member = await this.prisma.team_members.create({
      data: {
        name: dto.name,
        position: dto.position,
        department: dto.department,
        bio: dto.bio ?? null,
        linkedin_url: dto.linkedinUrl ?? null,
        github_url: dto.githubUrl ?? null,
        email: dto.email ?? null,
        display_order: dto.displayOrder,
        created_at: now,
        updated_at: now,
      },
    });
    return toTeamMemberResponse(member);
  }

  async update(
    memberId: number,
    dto: TeamMemberRequestDto,
  ): Promise<TeamMemberResponse> {
    await this.findOrThrow(memberId);
    const member = await this.prisma.team_members.update({
      where: { id: BigInt(memberId) },
      data: {
        name: dto.name,
        position: dto.position,
        department: dto.department,
        bio: dto.bio ?? null,
        linkedin_url: dto.linkedinUrl ?? null,
        github_url: dto.githubUrl ?? null,
        email: dto.email ?? null,
        display_order: dto.displayOrder,
        updated_at: nowLocal(),
      },
    });
    return toTeamMemberResponse(member);
  }

  async uploadImage(
    memberId: number,
    file: ImageFile | undefined,
  ): Promise<TeamMemberResponse> {
    const existing = await this.findOrThrow(memberId);
    const uploaded = await this.storage.uploadTeamMemberImage(memberId, file as ImageFile);
    const oldKey = existing.image_key;
    try {
      const member = await this.prisma.team_members.update({
        where: { id: existing.id },
        data: {
          image_key: uploaded.imageKey,
          image_url: uploaded.imageUrl,
          updated_at: nowLocal(),
        },
      });
      if (oldKey) {
        await this.cleanupImage(oldKey);
      }
      return toTeamMemberResponse(member);
    } catch (error) {
      try {
        await this.storage.deleteTeamMemberImage(uploaded.imageKey);
      } catch {
        // cleanup failure is secondary; surface the original failure
      }
      if (error instanceof Error) {
        throw error;
      }
      throw profileImageStorageFailed();
    }
  }

  async removeImage(memberId: number): Promise<void> {
    const existing = await this.findOrThrow(memberId);
    const oldKey = existing.image_key;
    if (!oldKey) {
      return;
    }
    await this.prisma.team_members.update({
      where: { id: existing.id },
      data: {
        image_key: null,
        image_url: null,
        updated_at: nowLocal(),
      },
    });
    await this.cleanupImage(oldKey);
  }

  async delete(memberId: number): Promise<void> {
    const existing = await this.findOrThrow(memberId);
    await this.prisma.team_members.delete({ where: { id: existing.id } });
    if (existing.image_key) {
      await this.cleanupImage(existing.image_key);
    }
  }

  async findOrThrow(memberId: number) {
    const member = await this.prisma.team_members.findUnique({
      where: { id: BigInt(memberId) },
    });
    if (!member) {
      throw teamMemberNotFound(memberId);
    }
    return member;
  }

  private async cleanupImage(imageKey: string): Promise<void> {
    try {
      await this.storage.deleteTeamMemberImage(imageKey);
    } catch (error) {
      this.logger.error(
        `Could not delete team member image with key ${imageKey}`,
        error as Error,
      );
    }
  }
}
