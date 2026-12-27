import { Injectable, Logger } from '@nestjs/common';
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';
import { loadEnv } from '../config/env.js';
import {
  invalidProfileImage,
  profileImageStorageFailed,
  profileImageTooLarge,
} from '../common/exceptions.js';

export const MAX_IMAGE_SIZE_BYTES = 500 * 1024;

export interface ImageFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname?: string;
}

export function validateImageFile(file: ImageFile | undefined): {
  contentType: string;
  extension: string;
} {
  if (!file || file.size === 0 || file.buffer.length === 0) {
    throw invalidProfileImage('Image file is required');
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES || file.buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw profileImageTooLarge();
  }
  if (!file.mimetype) {
    throw invalidProfileImage('Image content type is required');
  }
  const contentType = file.mimetype.toLowerCase();
  const content = file.buffer;
  const jpegOk =
    content.length >= 3 &&
    content[0] === 0xff &&
    content[1] === 0xd8 &&
    content[2] === 0xff;
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const pngOk =
    content.length >= pngSignature.length &&
    pngSignature.every((byte, index) => content[index] === byte);
  const webpOk =
    content.length >= 12 &&
    content.subarray(0, 4).toString('ascii') === 'RIFF' &&
    content.subarray(8, 12).toString('ascii') === 'WEBP';

  if (contentType === 'image/jpeg') {
    return jpegOk
      ? { contentType, extension: '.jpg' }
      : invalidContent();
  }
  if (contentType === 'image/png') {
    return pngOk ? { contentType, extension: '.png' } : invalidContent();
  }
  if (contentType === 'image/webp') {
    return webpOk ? { contentType, extension: '.webp' } : invalidContent();
  }
  throw invalidProfileImage('Only JPEG, PNG, and WEBP images are allowed');
}

function invalidContent(): never {
  throw invalidProfileImage('File contents do not match the declared image type');
}

export function buildObjectKey(
  keyPrefix: string,
  extension: string,
  uuid: string = randomUUID(),
): string {
  return `${keyPrefix}/${uuid}${extension}`;
}

export function buildPublicUrl(
  baseUrl: string,
  bucket: string,
  key: string,
): string {
  const base = baseUrl.replace(/\/+$/, '');
  const encodedBucket = encodeURIComponent(bucket);
  const encodedKey = key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${base}/${encodedBucket}/${encodedKey}`;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor() {
    loadEnv();
    const endpoint =
      process.env.SUPABASE_STORAGE_ENDPOINT ??
      process.env.SUPABASE_S3_ENDPOINT ??
      '';
    const region =
      process.env.SUPABASE_STORAGE_REGION ??
      process.env.SUPABASE_S3_REGION ??
      'local';
    const accessKeyId =
      process.env.SUPABASE_STORAGE_ACCESS_KEY ??
      process.env.SUPABASE_S3_ACCESS_KEY ??
      '';
    const secretAccessKey =
      process.env.SUPABASE_STORAGE_SECRET_KEY ??
      process.env.SUPABASE_S3_SECRET_KEY ??
      '';
    this.bucket = process.env.SUPABASE_STORAGE_BUCKET ?? '';
    this.publicBaseUrl =
      process.env.SUPABASE_STORAGE_PUBLIC_BASE_URL ??
      process.env.SUPABASE_PUBLIC_BASE_URL ??
      '';
    this.client = new S3Client({
      endpoint: endpoint || undefined,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
    });
  }

  uploadProfileImage(userId: string, file: ImageFile): Promise<UploadResult> {
    if (!userId) {
      throw new Error('User id is required for profile image storage');
    }
    return this.uploadObject(`users/${userId}/profile`, file);
  }

  uploadEventBanner(eventId: number, file: ImageFile): Promise<UploadResult> {
    if (!eventId || eventId < 1) {
      throw new Error('Event id must be positive for banner storage');
    }
    return this.uploadObject(`events/${eventId}/banners`, file);
  }

  uploadEventSpeakerImage(
    eventId: number,
    speakerId: number,
    file: ImageFile,
  ): Promise<UploadResult> {
    if (!eventId || eventId < 1 || !speakerId || speakerId < 1) {
      throw new Error(
        'Event and speaker ids must be positive for speaker image storage',
      );
    }
    return this.uploadObject(
      `events/${eventId}/speakers/${speakerId}`,
      file,
    );
  }

  uploadTeamMemberImage(
    memberId: number,
    file: ImageFile,
  ): Promise<UploadResult> {
    if (!memberId || memberId < 1) {
      throw new Error('Team member id must be positive for image storage');
    }
    return this.uploadObject(`team-members/${memberId}`, file);
  }

  getPublicUrl(objectKey: string): string {
    if (!objectKey || objectKey.trim().length === 0) {
      throw new Error('Storage object key is required');
    }
    return buildPublicUrl(this.publicBaseUrl, this.bucket, objectKey);
  }

  uploadGalleryImage(galleryId: number, file: ImageFile): Promise<UploadResult> {
    if (!galleryId || galleryId < 1) {
      throw new Error('Gallery id must be positive for image storage');
    }
    return this.uploadObject(`gallery/${galleryId}`, file);
  }

  uploadProjectImage(projectId: number, file: ImageFile): Promise<UploadResult> {
    if (!projectId || projectId < 1) {
      throw new Error('Project id must be positive for image storage');
    }
    return this.uploadObject(`projects/${projectId}`, file);
  }

  async deleteGalleryImage(objectKey: string): Promise<void> {
    await this.deleteObject(objectKey);
  }

  async deleteProjectImage(objectKey: string): Promise<void> {
    await this.deleteObject(objectKey);
  }

  async deleteProfileImage(objectKey: string): Promise<void> {
    await this.deleteObject(objectKey);
  }

  async deleteEventBanner(objectKey: string): Promise<void> {
    await this.deleteObject(objectKey);
  }

  async deleteEventSpeakerImage(objectKey: string): Promise<void> {
    await this.deleteObject(objectKey);
  }

  async deleteTeamMemberImage(objectKey: string): Promise<void> {
    await this.deleteObject(objectKey);
  }

  private async uploadObject(
    keyPrefix: string,
    file: ImageFile,
  ): Promise<UploadResult> {
    const { contentType, extension } = validateImageFile(file);
    const key = buildObjectKey(keyPrefix, extension);
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          ContentType: contentType,
          Body: file.buffer,
        }),
      );
      return {
        imageUrl: buildPublicUrl(this.publicBaseUrl, this.bucket, key),
        imageKey: key,
      };
    } catch (error) {
      this.logger.error('Failed to upload profile image', error as Error);
      throw profileImageStorageFailed();
    }
  }

  private async deleteObject(objectKey: string): Promise<void> {
    if (!objectKey || objectKey.trim().length === 0) {
      return;
    }
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: objectKey }),
      );
    } catch (error) {
      this.logger.error('Failed to delete profile image', error as Error);
      throw profileImageStorageFailed();
    }
  }
}

export interface UploadResult {
  imageUrl: string;
  imageKey: string;
}
