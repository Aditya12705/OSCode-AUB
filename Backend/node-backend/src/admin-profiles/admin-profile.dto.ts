import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { ProfileRequestDto } from '../profiles/profile.dto.js';

export class AdminProfileCreateDto {
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @ValidateNested()
  @Type(() => ProfileRequestDto)
  profile!: ProfileRequestDto;
}
