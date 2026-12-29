import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { AppException } from '../common/exceptions.js';
import { isValidLocalDateTime } from '../common/datetime.js';

export const EVENT_STATUSES = [
  'DRAFT',
  'UPCOMING',
  'PUBLISHED',
  'CANCELLED',
  'COMPLETED',
] as const;

export class EventRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  venue!: string;

  @IsString()
  startAt!: string;

  @IsString()
  endAt!: string;

  @IsString()
  registrationDeadline!: string;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'must be greater than 0' })
  capacity?: number | null;

  @IsIn(EVENT_STATUSES)
  status!: string;

  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  hostedBy?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  hostDescription?: string | null;

  /** Keep registration open past the deadline until the admin turns it off. */
  @IsOptional()
  @IsBoolean()
  registrationOverride?: boolean;
}

export function validateEventDates(dto: EventRequestDto): void {
  const errors: Record<string, string> = {};
  for (const field of ['startAt', 'endAt', 'registrationDeadline'] as const) {
    if (!isValidLocalDateTime(dto[field])) {
      errors[field] = 'must be a valid local date-time';
    }
  }
  if (Object.keys(errors).length > 0) {
    throw new AppException(
      400,
      'VALIDATION_FAILED',
      'Request validation failed',
      errors,
    );
  }
  const start = Date.parse(`${dto.startAt}Z`);
  const end = Date.parse(`${dto.endAt}Z`);
  if (!(end > start)) {
    throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
      endAfterStart: 'endAt must be after startAt',
    });
  }
  // The registration deadline stays admin-controlled and may fall after startAt
  // (or endAt) so registration can remain open while the event is running.
}
