import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles } from '../auth/decorators.js';
import { AppException } from '../common/exceptions.js';
import { parseJsonPart, validateDto } from '../common/validation.js';
import {
  extractFileField,
  extractJsonField,
  jsonAndImageInterceptor,
} from '../common/multipart.js';
import {
  javaOptionalIntQuery,
  javaRange,
  javaUuidParam,
} from '../common/java-params.js';
import { javaPatternCheck, validationError } from '../common/java-validation.js';
import {
  INDIAN_PHONE_PATTERN,
  ProfileNameUpdateDto,
  EnrollmentNumberUpdateDto,
  AcademicDetailsUpdateDto,
} from '../profiles/profile.dto.js';
import type { ProfileResponse } from '../profiles/profile.mapper.js';
import { ProfilesService } from '../profiles/profiles.service.js';
import type { ImageFile } from '../storage/storage.service.js';
import { AdminProfileCreateDto } from './admin-profile.dto.js';
import { AdminProfilesService } from './admin-profiles.service.js';
import { PageResponse } from '../events/events.service.js';

@Roles('ADMIN')
@Controller('api/v1/admin/profiles')
export class AdminProfilesController {
  constructor(
    private readonly service: AdminProfilesService,
    private readonly profiles: ProfilesService,
  ) {}

  @Post()
  @UseInterceptors(jsonAndImageInterceptor('request', 'image'))
  create(
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files?: Record<string, ImageFile[]>,
  ): Promise<ProfileResponse> {
    const dto = validateDto(
      AdminProfileCreateDto,
      parseJsonPart<unknown>(extractJsonField(body, files, 'request')),
    );
    return this.service.create(dto, extractFileField(files, 'image'));
  }

  @Get()
  list(
    @Query('page') pageRaw?: string,
    @Query('size') sizeRaw?: string,
    @Query('sortBy') sortBy = 'createdAt',
    @Query('sortOrder') sortOrder = 'DESC',
    @Query('search') search?: string,
    @Query('courseId') courseIdRaw?: string,
    @Query('departmentId') departmentIdRaw?: string,
    @Query('specializationId') specializationIdRaw?: string,
    @Query('academicYearId') academicYearIdRaw?: string,
  ): Promise<PageResponse<ProfileResponse>> {
    const page = javaRange(pageRaw, 0, 'list', 'page', 0);
    const size = javaRange(sizeRaw, 20, 'list', 'size', 1, 100);
    javaPatternCheck(sortBy, 'list.sortBy', /^(id|fullName|enrollmentNumber|createdAt|updatedAt)$/, '^(id|fullName|enrollmentNumber|createdAt|updatedAt)$');
    javaPatternCheck(sortOrder, 'list.sortOrder', /^(ASC|DESC)$/i, '(?i)^(ASC|DESC)$');
    if (search !== undefined && search.length > 150) throw validationError('list.search', 'size must be between 0 and 150');
    return this.service.list({
      page,
      size,
      sortBy,
      sortOrder,
      search,
      courseId: javaOptionalIntQuery(courseIdRaw, 'list', 'courseId', 1),
      departmentId: javaOptionalIntQuery(departmentIdRaw, 'list', 'departmentId', 1),
      specializationId: javaOptionalIntQuery(specializationIdRaw, 'list', 'specializationId', 1),
      academicYearId: javaOptionalIntQuery(academicYearIdRaw, 'list', 'academicYearId', 1),
    });
  }

  @Get('enrollment/:enrollmentNumber')
  getByEnrollmentNumber(
    @Param('enrollmentNumber') enrollmentNumber: string,
  ): Promise<ProfileResponse> {
    return this.service.getByEnrollmentNumber(enrollmentNumber);
  }

  @Get(':userId')
  get(@Param('userId') userId: string): Promise<ProfileResponse> {
    return this.service.get(javaUuidParam(userId, 'userId'));
  }

  @Patch(':userId/name')
  updateName(
    @Param('userId') userId: string,
    @Body() body: ProfileNameUpdateDto,
  ): Promise<ProfileResponse> {
    return this.profiles.updateName(
      javaUuidParam(userId, 'userId'),
      body,
    );
  }

  @Patch(':userId/enrollment-number')
  updateEnrollmentNumber(
    @Param('userId') userId: string,
    @Body() body: EnrollmentNumberUpdateDto,
  ): Promise<ProfileResponse> {
    return this.profiles.updateEnrollmentNumber(
      javaUuidParam(userId, 'userId'),
      body,
    );
  }

  @Patch(':userId/phone-number')
  updatePhoneNumber(
    @Param('userId') userId: string,
    @Body() body: Record<string, unknown>,
  ): Promise<ProfileResponse> {
    const value = body?.phoneNumber;
    if (typeof value !== 'string' || !INDIAN_PHONE_PATTERN.test(value)) {
      throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
        phoneNumberValid:
          'phoneNumber is required and must be a valid Indian mobile number',
      });
    }
    return this.profiles.updatePhoneNumber(
      javaUuidParam(userId, 'userId'),
      value,
    );
  }

  @Patch(':userId/academic-details')
  updateAcademicDetails(
    @Param('userId') userId: string,
    @Body() body: AcademicDetailsUpdateDto,
  ): Promise<ProfileResponse> {
    return this.profiles.updateAcademicDetails(
      javaUuidParam(userId, 'userId'),
      body,
    );
  }

  @Patch(':userId/profile-image')
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  uploadProfileImage(
    @Param('userId') userId: string,
    @UploadedFile() image?: ImageFile,
  ): Promise<ProfileResponse> {
    if (!image) throw new Error('MissingServletRequestPartException');
    return this.profiles.uploadProfileImage(
      javaUuidParam(userId, 'userId'),
      image,
    );
  }

  @Delete(':userId/profile-image')
  @HttpCode(204)
  async deleteProfileImage(@Param('userId') userId: string): Promise<void> {
    await this.profiles.deleteProfileImage(javaUuidParam(userId, 'userId'));
  }

  @Delete(':userId')
  @HttpCode(204)
  async delete(@Param('userId') userId: string): Promise<void> {
    await this.service.delete(javaUuidParam(userId, 'userId'));
  }
}
