import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { ImageFile } from '../storage/storage.service.js';

const MAX_MULTIPART_FILE_BYTES = 10 * 1024 * 1024;

/** Accepts the JSON part either as a plain field or as an application/json file part. */
export function jsonAndImageInterceptor(jsonField: string, imageField: string) {
  return FileFieldsInterceptor(
    [
      { name: jsonField, maxCount: 1 },
      { name: imageField, maxCount: 1 },
    ],
    { limits: { fileSize: MAX_MULTIPART_FILE_BYTES } },
  );
}

export function extractJsonField(
  body: Record<string, unknown> | undefined,
  files: Record<string, ImageFile[]> | undefined,
  field: string,
): unknown {
  const bodyValue = body?.[field];
  if (bodyValue !== undefined) {
    return bodyValue;
  }
  const filePart = files?.[field]?.[0];
  if (filePart) {
    return filePart.buffer.toString('utf8');
  }
  return undefined;
}

export function extractFileField(
  files: Record<string, ImageFile[]> | undefined,
  field: string,
): ImageFile | undefined {
  return files?.[field]?.[0];
}
