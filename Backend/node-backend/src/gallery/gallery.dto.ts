import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class GalleryRequestDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(200, { message: 'must be at most 200 characters' })
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20000)
  description?: string | null;

  @IsInt()
  @Min(1)
  eventId!: number;
}
