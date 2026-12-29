import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface AcademicOptionResponse {
  id: number;
  name: string;
  parentId: number | null;
}

@Injectable()
export class AcademicOptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async courses(): Promise<AcademicOptionResponse[]> {
    // Custom entries belong to the student's profile, not the shared menu.
    const names = ['B.Tech', 'B.Sc', 'BCA', 'M.Sc', 'M.Tech', 'MCA', 'Ph.D', 'Other'];
    // Rows are stored with and without the trailing dot ("B.Sc." vs "B.Sc").
    const key = (name: string) => name.trim().replace(/\.+$/, '').toLowerCase();
    const order = new Map(names.map((name, index) => [key(name), index]));
    const rows = await this.prisma.courses.findMany();
    return rows
      .filter((row) => order.has(key(row.name)))
      .sort((a, b) => (order.get(key(a.name)) ?? 0) - (order.get(key(b.name)) ?? 0))
      .map((row) => ({ id: Number(row.course_id), name: row.name, parentId: null }));
  }

  async departments(courseId?: number): Promise<AcademicOptionResponse[]> {
    const rows = await this.prisma.departments.findMany({
      where: courseId === undefined ? undefined : { course_id: BigInt(courseId) },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => ({
      id: Number(row.department_id),
      name: row.name,
      parentId: Number(row.course_id),
    }));
  }

  async specializations(
    departmentId?: number,
  ): Promise<AcademicOptionResponse[]> {
    const rows = await this.prisma.specializations.findMany({
      where:
        departmentId === undefined
          ? undefined
          : { department_id: BigInt(departmentId) },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => ({
      id: Number(row.specialization_id),
      name: row.name,
      parentId: Number(row.department_id),
    }));
  }

  async academicYears(): Promise<AcademicOptionResponse[]> {
    const rows = await this.prisma.academic_years.findMany({
      orderBy: { sort_order: 'asc' },
    });
    const rank = (name: string) => {
      const match =
        name.match(/\b([1-4])(?:st|nd|rd|th)?\b/i) ??
        name.match(/year\s+([1-4])/i);
      return match ? Number(match[1]) : 99;
    };
    return rows
      .filter(
        (row) =>
          /\b(?:1st|2nd|3rd|4th)\s+year\b/i.test(row.name) ||
          /^\s*year\s+[1-4]\s*$/i.test(row.name),
      )
      .map((row) => ({
        id: Number(row.academic_year_id),
        name: row.name,
        parentId: Number(row.sort_order) >>> 0,
      }))
      .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  }
}
