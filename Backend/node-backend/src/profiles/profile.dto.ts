import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

export const INDIAN_PHONE_PATTERN = /^\+91[ -]?[6-9][0-9]{9}$/;

export class ProfileRequestDto {
  @IsString()
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(150, { message: 'size must be between 0 and 150' })
  fullName!: string;

  @IsString()
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(40, { message: 'size must be between 0 and 40' })
  enrollmentNumber!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(INDIAN_PHONE_PATTERN)
  phoneNumber!: string;

  @IsInt()
  @Min(1)
  courseId!: number;

  @IsInt()
  @Min(1)
  departmentId!: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  customCourseName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  customDepartmentName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  specializationId?: number;

  @IsInt()
  @Min(1)
  academicYearId!: number;
}

export class ProfileNameUpdateDto {
  @IsString()
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(150, { message: 'size must be between 0 and 150' })
  fullName!: string;
}

export class EnrollmentNumberUpdateDto {
  @IsString()
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(40, { message: 'size must be between 0 and 40' })
  enrollmentNumber!: string;
}

export class AcademicDetailsUpdateDto {
  @IsInt()
  @Min(1)
  courseId!: number;

  @IsInt()
  @Min(1)
  departmentId!: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  customCourseName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  customDepartmentName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  specializationId?: number;

  @IsInt()
  @Min(1)
  academicYearId!: number;
}
