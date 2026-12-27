import { IsBoolean } from 'class-validator';

export class AttendanceSessionSettingsDto {
  @IsBoolean({ message: 'must not be null' })
  active!: boolean;
}
