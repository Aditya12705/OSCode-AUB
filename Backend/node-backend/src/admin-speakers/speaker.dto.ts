import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class SpeakerRequestDto {
  @IsString()
  @IsNotEmpty({ message: 'must not be blank' })
  @Matches(/\S/, { message: 'must not be blank' })
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  designation?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  organisation?: string | null;
}
