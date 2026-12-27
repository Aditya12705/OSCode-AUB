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
    const rows = await this.prisma.courses.findMany({
      orderBy: { name: 'asc' },
    });
    const rank = (name: string) => {
      const normalized = name.trim().toLowerCase();
      if (normalized.startsWith('ph.d')) return 100;
      if (normalized === 'other') return 101;
      if (normalized === 'b.tech') return 1;
      if (normalized === 'b.sc') return 2;
      if (normalized === 'bca') return 3;
      if (normalized === 'm.sc') return 4;
      if (normalized === 'm.tech') return 5;
      if (normalized === 'mca') return 6;
      return 50;
    };
    return rows
      .filter((row) => !/\be[\s-]?course\b/i.test(row.name))
      .map((row) => ({
        id: Number(row.course_id),
        name: row.name,
        parentId: null,
      }))
      .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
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
