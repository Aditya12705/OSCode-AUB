import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService, ImageFile } from '../storage/storage.service.js';
import { nowLocal } from '../common/datetime.js';
import {
  eventNotFound,
  eventSpeakerNotFound,
} from '../common/exceptions.js';
import { EventSpeakerResponse, toSpeakerResponse } from '../events/event.mapper.js';
import { SpeakerRequestDto } from './speaker.dto.js';

@Injectable()
export class AdminSpeakersService {
  private readonly logger = new Logger(AdminSpeakersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private async findEvent(eventId: number) {
    const event = await this.prisma.events.findUnique({
      where: { event_id: BigInt(eventId) },
    });
    if (!event) {
      throw eventNotFound(eventId);
    }
    return event;
  }

  private async findSpeaker(eventId: number, speakerId: number) {
    const speaker = await this.prisma.event_speakers.findFirst({
      where: { speaker_id: BigInt(speakerId), event_id: BigInt(eventId) },
    });
    if (!speaker) {
      throw eventSpeakerNotFound(speakerId);
    }
    return speaker;
  }

  async list(eventId: number): Promise<EventSpeakerResponse[]> {
    await this.findEvent(eventId);
    const speakers = await this.prisma.event_speakers.findMany({
      where: { event_id: BigInt(eventId) },
      orderBy: { speaker_id: 'asc' },
    });
    return speakers.map(toSpeakerResponse);
  }

  async get(eventId: number, speakerId: number): Promise<EventSpeakerResponse> {
    await this.findEvent(eventId);
    return toSpeakerResponse(await this.findSpeaker(eventId, speakerId));
  }

  async create(
    eventId: number,
    dto: SpeakerRequestDto,
    image?: ImageFile,
  ): Promise<EventSpeakerResponse> {
    await this.findEvent(eventId);
    const now = nowLocal();
    const speaker = await this.prisma.event_speakers.create({
      data: {
        event_id: BigInt(eventId),
        name: dto.name,
        designation: dto.designation ?? null,
        organisation: dto.organisation ?? null,
        created_at: now,
        updated_at: now,
      },
    });
    if (this.hasImage(image)) {
      return this.replaceImage(eventId, speaker, image as ImageFile);
    }
    return toSpeakerResponse(speaker);
  }

  async update(
    eventId: number,
    speakerId: number,
    dto: SpeakerRequestDto,
    image?: ImageFile,
  ): Promise<EventSpeakerResponse> {
    await this.findEvent(eventId);
    const speaker = await this.findSpeaker(eventId, speakerId);
    const updated = await this.prisma.event_speakers.update({
      where: { speaker_id: speaker.speaker_id },
      data: {
        name: dto.name,
        designation: dto.designation ?? null,
        organisation: dto.organisation ?? null,
        updated_at: nowLocal(),
      },
    });
    if (this.hasImage(image)) {
      return this.replaceImage(eventId, updated, image as ImageFile);
    }
    return toSpeakerResponse(updated);
  }

  async delete(eventId: number, speakerId: number): Promise<void> {
    await this.findEvent(eventId);
    const speaker = await this.findSpeaker(eventId, speakerId);
    const imageKey = speaker.image_key;
    await this.prisma.event_speakers.delete({
      where: { speaker_id: speaker.speaker_id },
    });
    if (imageKey) {
      try {
        await this.storage.deleteEventSpeakerImage(imageKey);
      } catch (error) {
        this.logger.error(
          `Could not delete speaker image with key ${imageKey}`,
          error as Error,
        );
      }
    }
  }

  private hasImage(file?: ImageFile): boolean {
    return Boolean(file && file.size > 0 && file.buffer.length > 0);
  }

  private async replaceImage(
    eventId: number,
    speaker: { speaker_id: bigint; image_key: string | null },
    file: ImageFile,
  ): Promise<EventSpeakerResponse> {
    const uploaded = await this.storage.uploadEventSpeakerImage(
      eventId,
      Number(speaker.speaker_id),
      file,
    );
    const oldKey = speaker.image_key;
    try {
      const saved = await this.prisma.event_speakers.update({
        where: { speaker_id: speaker.speaker_id },
        data: {
          image_key: uploaded.imageKey,
          image_url: uploaded.imageUrl,
          updated_at: nowLocal(),
        },
      });
      if (oldKey) {
        try {
          await this.storage.deleteEventSpeakerImage(oldKey);
        } catch (error) {
          this.logger.error(
            `Could not delete replaced speaker image with key ${oldKey}`,
            error as Error,
          );
        }
      }
      return toSpeakerResponse(saved);
    } catch (error) {
      try {
        await this.storage.deleteEventSpeakerImage(uploaded.imageKey);
      } catch {
        // ignore cleanup failure
      }
      throw error;
    }
  }
}
