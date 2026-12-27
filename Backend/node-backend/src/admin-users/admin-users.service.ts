import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { nowLocal, formatLocalDateTime } from '../common/datetime.js';
import {
  userNotFound,
  userRoleNotFound,
  invalidEventQuery,
} from '../common/exceptions.js';
import { AppException } from '../common/exceptions.js';
import {
  PROFILE_INCLUDE,
  toProfileResponse,
  ProfileResponse,
} from '../profiles/profile.mapper.js';

export interface UserResponse {
  id: string;
  email: string;
  accountStatus: string;
  roles: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDirectoryEntry {
  user: UserResponse;
  profile: ProfileResponse | null;
}

export interface AdminUserRoleResponse {
  roleId: number;
  roleName: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

interface UserWithRelations {
  id: string;
  email: string;
  account_status: string;
  created_at: Date;
  updated_at: Date;
  users_roles: Array<{ roles: { role_id: bigint; role_name: string } }>;
  profiles: Parameters<typeof toProfileResponse>[0] | null;
}

const USER_INCLUDE = {
  users_roles: { include: { roles: true } },
  profiles: { include: PROFILE_INCLUDE },
} as const;

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  private toUserResponse(user: UserWithRelations): UserResponse {
    return {
      id: user.id,
      email: user.email,
      accountStatus: user.account_status,
      roles: user.users_roles.map((entry) => entry.roles.role_name).sort(),
      createdAt: formatLocalDateTime(user.created_at),
      updatedAt: formatLocalDateTime(user.updated_at),
    };
  }

  async list(params: {
    page: number;
    size: number;
    sortBy: string;
    sortOrder: string;
    search?: string;
    accountStatus?: string;
    role?: string;
    courseId?: number;
    departmentId?: number;
    academicYearId?: number;
  }): Promise<PageResponse<AdminUserDirectoryEntry>> {
    const {
      page,
      size,
      sortBy,
      sortOrder,
      search,
      accountStatus,
      role,
      courseId,
      departmentId,
      academicYearId,
    } = params;
    if (page < 0 || size < 1 || size > 100) {
      throw invalidEventQuery(
        'Page must be non-negative and size must be between 1 and 100',
      );
    }
    if (search !== undefined && search.length > 150) {
      throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
        search: 'size must be between 0 and 150',
      });
    }
    if (role !== undefined && role.length > 50) {
      throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
        role: 'size must be between 0 and 50',
      });
    }

    const where: Record<string, unknown> = {};
    if (accountStatus !== undefined) {
      where.account_status = accountStatus;
    }
    if (role !== undefined && role.trim().length > 0) {
      where.users_roles = {
        some: {
          roles: {
            role_name: { equals: role.trim(), mode: 'insensitive' },
          },
        },
      };
    }
    const profileFilters: Record<string, unknown> = {};
    if (courseId !== undefined) profileFilters.course_id = BigInt(courseId);
    if (departmentId !== undefined) profileFilters.department_id = BigInt(departmentId);
    if (academicYearId !== undefined) profileFilters.academic_year_id = BigInt(academicYearId);
    if (Object.keys(profileFilters).length > 0) {
      where.profiles = { is: profileFilters };
    }
    if (search !== undefined && search.trim().length > 0) {
      const term = search.trim();
      where.OR = [
        { email: { contains: term, mode: 'insensitive' } },
        { profiles: { is: { full_name: { contains: term, mode: 'insensitive' } } } },
        {
          profiles: {
            is: { enrollment_number: { contains: term, mode: 'insensitive' } },
          },
        },
      ];
    }

    const direction = sortOrder.toUpperCase() === 'DESC' ? 'desc' : 'asc';
    const fieldMap: Record<string, string> = {
      id: 'id',
      email: 'email',
      accountStatus: 'account_status',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    };
    const sortField = fieldMap[sortBy];
    if (!sortField) {
      throw new AppException(400, 'VALIDATION_FAILED', 'Request validation failed', {
        sortBy: 'must match ^(id|email|accountStatus|createdAt|updatedAt)$',
      });
    }
    const orderBy: Array<Record<string, string>> = [
      { [sortField]: direction },
    ];
    if (sortBy !== 'id') {
      orderBy.push({ id: direction });
    }

    const [totalElements, users] = await Promise.all([
      this.prisma.public_users.count({ where }),
      this.prisma.public_users.findMany({
        where,
        include: USER_INCLUDE,
        orderBy,
        skip: page * size,
        take: size,
      }),
    ]);
    const content = users.map((user) => ({
      user: this.toUserResponse(user as unknown as UserWithRelations),
      profile: user.profiles
        ? toProfileResponse(user.profiles as unknown as Parameters<typeof toProfileResponse>[0])
        : null,
    }));
    const totalPages = size > 0 ? Math.ceil(totalElements / size) : 0;
    return {
      content,
      page,
      size,
      totalElements,
      totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    };
  }

  async getByEmail(email: string): Promise<UserResponse> {
    const user = await this.prisma.public_users.findUnique({
      where: { email },
      include: USER_INCLUDE,
    });
    if (!user) {
      throw userNotFound();
    }
    return this.toUserResponse(user as unknown as UserWithRelations);
  }

  async activate(userId: string): Promise<UserResponse> {
    const current = await this.findUser(userId);
    if (current.account_status === 'ACTIVE') {
      const full = await this.prisma.public_users.findUniqueOrThrow({ where: { id: userId }, include: USER_INCLUDE });
      return this.toUserResponse(full as unknown as UserWithRelations);
    }
    const updated = await this.prisma.public_users.update({
      where: { id: userId },
      data: {
        account_status: 'ACTIVE',
        updated_at: nowLocal(),
        version: { increment: 1 },
      },
      include: USER_INCLUDE,
    });
    return this.toUserResponse(updated as unknown as UserWithRelations);
  }

  async disable(userId: string): Promise<UserResponse> {
    const current = await this.findUser(userId);
    if (current.account_status === 'DISABLED') {
      const full = await this.prisma.public_users.findUniqueOrThrow({ where: { id: userId }, include: USER_INCLUDE });
      return this.toUserResponse(full as unknown as UserWithRelations);
    }
    const updated = await this.prisma.public_users.update({
      where: { id: userId },
      data: {
        account_status: 'DISABLED',
        updated_at: nowLocal(),
        version: { increment: 1 },
      },
      include: USER_INCLUDE,
    });
    return this.toUserResponse(updated as unknown as UserWithRelations);
  }

  async availableRoles(): Promise<AdminUserRoleResponse[]> {
    const roles = await this.prisma.roles.findMany({
      orderBy: { role_name: 'asc' },
    });
    return roles.map((role) => ({
      roleId: Number(role.role_id),
      roleName: role.role_name,
    }));
  }

  async roles(userId: string): Promise<AdminUserRoleResponse[]> {
    const user = await this.findUser(userId);
    return user.users_roles
      .map((entry) => ({
        roleId: Number(entry.roles.role_id),
        roleName: entry.roles.role_name,
      }))
      .sort((a, b) => a.roleName.localeCompare(b.roleName));
  }

  async assignRole(
    userId: string,
    roleId: number,
  ): Promise<AdminUserRoleResponse[]> {
    await this.findUser(userId);
    const role = await this.prisma.roles.findUnique({
      where: { role_id: BigInt(roleId) },
    });
    if (!role) {
      throw userRoleNotFound();
    }
    let created = false;
    try {
      await this.prisma.users_roles.create({
        data: { user_id: userId, role_id: role.role_id },
      });
      created = true;
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (code !== 'P2002') {
        throw error;
      }
    }
    if (created) {
      await this.prisma.public_users.update({
        where: { id: userId },
        data: { updated_at: nowLocal(), version: { increment: 1 } },
      });
    }
    return this.roles(userId);
  }

  async removeRole(userId: string, roleId: number): Promise<void> {
    await this.findUser(userId);
    const role = await this.prisma.roles.findUnique({
      where: { role_id: BigInt(roleId) },
    });
    if (!role) {
      throw userRoleNotFound();
    }
    const existing = await this.prisma.users_roles.findUnique({
      where: { user_id_role_id: { user_id: userId, role_id: role.role_id } },
    });
    if (!existing) {
      throw userRoleNotFound();
    }
    await this.prisma.users_roles.delete({
      where: { user_id_role_id: { user_id: userId, role_id: role.role_id } },
    });
    await this.prisma.public_users.update({
      where: { id: userId },
      data: { updated_at: nowLocal(), version: { increment: 1 } },
    });
  }

  private async findUser(userId: string) {
    const user = await this.prisma.public_users.findUnique({
      where: { id: userId },
      include: {
        users_roles: { include: { roles: true } },
      },
    });
    if (!user) {
      throw userNotFound();
    }
    return user;
  }
}
