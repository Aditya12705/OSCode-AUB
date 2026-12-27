import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { AuthContext } from './auth.types.js';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentAuth = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthContext => {
    const request = context.switchToHttp().getRequest<{ auth: AuthContext }>();
    return request.auth;
  },
);
