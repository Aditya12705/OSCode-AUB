import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import { AttendanceService } from './attendance.service.js';

export class AttendanceScanRequestDto {
  @IsString()
  @IsNotEmpty({ message: 'must not be blank' })
  @MaxLength(8192, { message: 'size must be between 0 and 8192' })
  token!: string;
}

function parseEventId(raw: string): number {
  if (!/^-?\d+$/.test(raw)) {
    throw new Error('Method argument type mismatch');
  }
  return Number(raw);
}

@Controller('api/attendance')
export class PassController {
  constructor(private readonly service: AttendanceService) {}

  @Post('claim')
  @HttpCode(200)
  claim(@Body() body: AttendanceScanRequestDto) {
    return this.service.claim(body.token);
  }
}

@Roles('USER')
@Controller('api/attendance')
export class AttendanceController {
  constructor(private readonly service: AttendanceService) {}

  @Post('redeem')
  @HttpCode(200)
  redeem(@CurrentAuth() auth: AuthContext, @Body() body: AttendanceScanRequestDto) {
    return this.service.redeem(auth.userId, body.token);
  }

  @Post('scan')
  @HttpCode(200)
  scan(
    @CurrentAuth() auth: AuthContext,
    @Body() body: AttendanceScanRequestDto,
  ) {
    return this.service.scan(auth.userId, body.token);
  }

  @Get('me/:eventId')
  async mine(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId') rawId: string,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.service.myAttendance(
      auth.userId,
      parseEventId(rawId),
    );
    if (result === null) {
      res.status(200).send();
      return;
    }
    res.status(200).json(result);
  }
}
