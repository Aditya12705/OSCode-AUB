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
} from '@nestjs/common';
import { Roles } from '../auth/decorators.js';
import {
  javaIntParam,
  javaOptionalIntQuery,
  javaRange,
  javaUuidParam,
} from '../common/java-params.js';
import { javaPatternCheck, validationError } from '../common/java-validation.js';
import {
  AdminUserDirectoryEntry,
  AdminUserRoleResponse,
  AdminUsersService,
  PageResponse,
  UserResponse,
} from './admin-users.service.js';

@Roles('ADMIN')
@Controller('api/admin/users')
export class AdminUsersController {
  constructor(private readonly service: AdminUsersService) {}

  @Get()
  list(
    @Query('page') pageRaw?: string,
    @Query('size') sizeRaw?: string,
    @Query('sortBy') sortBy = 'email',
    @Query('sortOrder') sortOrder = 'ASC',
    @Query('search') search?: string,
    @Query('accountStatus') accountStatus?: string,
    @Query('role') role?: string,
    @Query('courseId') courseIdRaw?: string,
    @Query('departmentId') departmentIdRaw?: string,
    @Query('academicYearId') academicYearIdRaw?: string,
  ): Promise<PageResponse<AdminUserDirectoryEntry>> {
    const page = javaRange(pageRaw, 0, 'list', 'page', 0);
    const size = javaRange(sizeRaw, 20, 'list', 'size', 1, 100);
    javaPatternCheck(sortBy, 'list.sortBy', /^(id|email|accountStatus|createdAt|updatedAt)$/, '^(id|email|accountStatus|createdAt|updatedAt)$');
    javaPatternCheck(sortOrder, 'list.sortOrder', /^(ASC|DESC)$/i, '(?i)^(ASC|DESC)$');
    if (search !== undefined && search.length > 150) throw validationError('list.search', 'size must be between 0 and 150');
    if (role !== undefined && role.length > 50) throw validationError('list.role', 'size must be between 0 and 50');
    if (accountStatus !== undefined && !['ACTIVE', 'DISABLED'].includes(accountStatus)) {
      throw new Error('Method argument type mismatch');
    }
    return this.service.list({
      page,
      size,
      sortBy,
      sortOrder,
      search,
      accountStatus,
      role,
      courseId: javaOptionalIntQuery(courseIdRaw, 'list', 'courseId', 1),
      departmentId: javaOptionalIntQuery(departmentIdRaw, 'list', 'departmentId', 1),
      academicYearId: javaOptionalIntQuery(academicYearIdRaw, 'list', 'academicYearId', 1),
    });
  }

  @Get('by-email')
  byEmail(@Query('email') email?: string): Promise<UserResponse> {
    if (email === undefined) {
      throw new Error('MissingServletRequestParameterException');
    }
    if (email.length > 254) {
      throw validationError('byEmail.email', 'size must be between 0 and 254');
    }
    return this.service.getByEmail(email);
  }

  @Patch(':userId/activate')
  activate(@Param('userId') userId: string): Promise<UserResponse> {
    return this.service.activate(javaUuidParam(userId, 'userId'));
  }

  @Patch(':userId/disable')
  disable(@Param('userId') userId: string): Promise<UserResponse> {
    return this.service.disable(javaUuidParam(userId, 'userId'));
  }

  @Get('roles')
  availableRoles(): Promise<AdminUserRoleResponse[]> {
    return this.service.availableRoles();
  }

  @Get(':userId/roles')
  roles(@Param('userId') userId: string): Promise<AdminUserRoleResponse[]> {
    return this.service.roles(javaUuidParam(userId, 'userId'));
  }

  @Post(':userId/roles')
  @HttpCode(200)
  assignRole(
    @Param('userId') userId: string,
    @Body() body: { roleId?: unknown },
  ): Promise<AdminUserRoleResponse[]> {
    const roleId = body?.roleId;
    if (typeof roleId !== 'number' || !Number.isInteger(roleId)) {
      throw new Error('HttpMessageNotReadableException');
    }
    if (roleId < 1) throw validationError('roleId', 'must be greater than or equal to 1');
    return this.service.assignRole(javaUuidParam(userId, 'userId'), roleId);
  }

  @Delete(':userId/roles/:roleId')
  @HttpCode(204)
  async removeRole(
    @Param('userId') userId: string,
    @Param('roleId') roleId: string,
  ): Promise<void> {
    await this.service.removeRole(
      javaUuidParam(userId, 'userId'),
      javaIntParam(roleId, 'removeRole', 'roleId', 1),
    );
  }
}
