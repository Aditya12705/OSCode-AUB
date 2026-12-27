import { Controller, Get, HttpStatus, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import { UsersService } from './users.service.js';
import type { UserResponse } from './users.service.js';

@Controller('api/v1/users')
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Get('me')
  @Roles('USER', 'ADMIN')
  getCurrentUser(@CurrentAuth() auth: AuthContext): Promise<UserResponse> {
    return this.service.getById(auth.userId);
  }

  @Post('me')
  async provisionCurrentUser(
    @CurrentAuth() auth: AuthContext,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.service.provisionCurrentUser(auth);
    res
      .status(result.created ? HttpStatus.CREATED : HttpStatus.OK)
      .json(result.user);
  }
}
