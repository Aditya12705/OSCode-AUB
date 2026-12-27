import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsUrl,
  MaxLength,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const emptyToNull = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
};

export class TeamMemberRequestDto {
  @Transform(trimString)
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(150)
  name!: string;

  @Transform(trimString)
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(150)
  position!: string;

  @Transform(trimString)
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(150)
  department!: string;

  @IsOptional()
  @Transform(emptyToNull)
  @MaxLength(10000)
  bio?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @MaxLength(2048)
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  linkedinUrl?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @MaxLength(2048)
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  githubUrl?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @MaxLength(254)
  @IsEmail()
  email?: string | null;

  @IsInt()
  displayOrder!: number;
}
