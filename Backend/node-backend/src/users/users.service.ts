import { Injectable } from '@nestjs/common';
import { isEmail } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { invalidJwtClaims, userNotFound } from '../common/exceptions.js';
import { formatLocalDateTime, nowLocal } from '../common/datetime.js';
import { AuthContext } from '../auth/auth.types.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface UserResponse {
  id: string;
  email: string;
  accountStatus: string;
  roles: string[];
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getById(userId: string): Promise<UserResponse> {
    const user = await this.prisma.public_users.findUnique({
      where: { id: userId },
      include: { users_roles: { include: { roles: true } } },
    });
    if (!user) {
      throw userNotFound();
    }
    if (user.account_status !== 'ACTIVE') {
      throw new Error('Account is disabled');
    }
    return this.toResponse(user);
  }

  async provisionCurrentUser(auth: AuthContext): Promise<{
    user: UserResponse;
    created: boolean;
  }> {
    const subject = auth.userId;
    const email = auth.email ?? null;
    if (
      !UUID_PATTERN.test(subject) ||
      typeof email !== 'string' ||
      email.trim().length === 0 ||
      email.length > 254 ||
      !isEmail(email)
    ) {
      throw invalidJwtClaims();
    }

    const existing = await this.prisma.public_users.findUnique({
      where: { id: subject },
      include: { users_roles: { include: { roles: true } } },
    });
    if (existing) {
      return { user: this.toResponse(existing), created: false };
    }

    const role = await this.prisma.roles.findUnique({
      where: { role_name: 'USER' },
    });
    if (!role) {
      throw new Error('Seeded USER role is missing');
    }
    const now = nowLocal();
    try {
      const created = await this.prisma.public_users.create({
        data: {
          id: subject,
          email,
          account_status: 'ACTIVE',
          version: 0,
          created_at: now,
          updated_at: now,
          users_roles: {
            create: [{ role_id: role.role_id }],
          },
        },
        include: { users_roles: { include: { roles: true } } },
      });
      return { user: this.toResponse(created), created: true };
    } catch (error) {
      const raced = await this.prisma.public_users.findUnique({
        where: { id: subject },
        include: { users_roles: { include: { roles: true } } },
      });
      if (raced) {
        return { user: this.toResponse(raced), created: false };
      }
      throw error;
    }
  }

  private toResponse(user: {
    id: string;
    email: string;
    account_status: string;
    created_at: Date;
    updated_at: Date;
    users_roles: Array<{ roles: { role_name: string } }>;
  }): UserResponse {
    const roles = user.users_roles
      .map((entry) => entry.roles.role_name)
      .sort();
    return {
      id: user.id,
      email: user.email,
      accountStatus: user.account_status,
      roles,
      createdAt: formatLocalDateTime(user.created_at),
      updatedAt: formatLocalDateTime(user.updated_at),
    };
  }
}
