import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import {
  AppException,
} from '../common/exceptions.js';
import { parseJsonPart, validateDto } from '../common/validation.js';
import {
  extractFileField,
  extractJsonField,
  jsonAndImageInterceptor,
} from '../common/multipart.js';
import type { ImageFile } from '../storage/storage.service.js';
import {
  AcademicDetailsUpdateDto,
  EnrollmentNumberUpdateDto,
  INDIAN_PHONE_PATTERN,
  ProfileNameUpdateDto,
  ProfileRequestDto,
} from './profile.dto.js';
import { ProfileResponse } from './profile.mapper.js';
import { ProfilesService } from './profiles.service.js';

@Roles('USER')
@Controller('api/v1/profiles')
export class ProfilesController {
  constructor(private readonly service: ProfilesService) {}

  @Post('me')
  @UseInterceptors(jsonAndImageInterceptor('profile', 'image'))
  async create(
    @CurrentAuth() auth: AuthContext,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files?: Record<string, ImageFile[]>,
  ): Promise<ProfileResponse> {
    const profilePart = extractJsonField(body, files, 'profile');
    if (profilePart === undefined) throw new Error('MissingServletRequestPartException');
    const parsed = parseJsonPart<unknown>(profilePart);
    const request = validateDto(ProfileRequestDto, parsed);
    return this.service.create(
      auth.userId,
      request,
      extractFileField(files, 'image'),
    );
  }

  @Get('me')
  get(
    @CurrentAuth() auth: AuthContext,
  ): Promise<ProfileResponse | null> {
    return this.service.getByUserIdOptional(auth.userId);
  }

  @Get('me/registrations')
  history(@CurrentAuth() auth: AuthContext) {
    return this.service.registrationHistory(auth.userId);
  }

  @Get('me/qr')
  getPersonalQr(@CurrentAuth() auth: AuthContext) {
    return this.service.getPersonalQr(auth.userId);
  }

  @Patch('me/name')
  updateName(
    @CurrentAuth() auth: AuthContext,
    @Body() body: ProfileNameUpdateDto,
  ): Promise<ProfileResponse> {
    return this.service.updateName(auth.userId, body);
  }

  @Patch('me/enrollment-number')
  updateEnrollmentNumber(
    @CurrentAuth() auth: AuthContext,
    @Body() body: EnrollmentNumberUpdateDto,
  ): Promise<ProfileResponse> {
    return this.service.updateEnrollmentNumber(auth.userId, body);
  }

  @Patch('me/phone-number')
  updatePhoneNumber(
    @CurrentAuth() auth: AuthContext,
    @Body() body: Record<string, unknown>,
  ): Promise<ProfileResponse> {
    const value = body?.phoneNumber;
    if (typeof value !== 'string' || !INDIAN_PHONE_PATTERN.test(value)) {
      throw new AppException(
        400,
        'VALIDATION_FAILED',
        'Request validation failed',
        {
          phoneNumberValid:
            'phoneNumber is required and must be a valid Indian mobile number',
        },
      );
    }
    return this.service.updatePhoneNumber(auth.userId, value);
  }

  @Patch('me/academic-details')
  updateAcademicDetails(
    @CurrentAuth() auth: AuthContext,
    @Body() body: AcademicDetailsUpdateDto,
  ): Promise<ProfileResponse> {
    return this.service.updateAcademicDetails(auth.userId, body);
  }

  @Patch('me/profile-image')
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  uploadProfileImage(
    @CurrentAuth() auth: AuthContext,
    @UploadedFile() image?: ImageFile,
  ): Promise<ProfileResponse> {
    if (!image) throw new Error('MissingServletRequestPartException');
    return this.service.uploadProfileImage(auth.userId, image);
  }

  @Delete('me/profile-image')
  @HttpCode(204)
  async deleteProfileImage(@CurrentAuth() auth: AuthContext): Promise<void> {
    await this.service.deleteProfileImage(auth.userId);
  }
}
