import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../auth/decorators.js';
import { javaOptionalIntQuery } from '../common/java-params.js';
import {
  AcademicOptionsService,
  AcademicOptionResponse,
} from './academic-options.service.js';

@Roles('USER')
@Controller('api/v1/academic-options')
export class AcademicOptionsController {
  constructor(private readonly service: AcademicOptionsService) {}

  @Get('courses')
  courses(): Promise<AcademicOptionResponse[]> {
    return this.service.courses();
  }

  @Get('departments')
  departments(
    @Query('courseId') courseId?: string,
  ): Promise<AcademicOptionResponse[]> {
    return this.service.departments(
      javaOptionalIntQuery(courseId, 'departments', 'courseId', 1),
    );
  }

  @Get('specializations')
  specializations(
    @Query('departmentId') departmentId?: string,
  ): Promise<AcademicOptionResponse[]> {
    return this.service.specializations(
      javaOptionalIntQuery(departmentId, 'specializations', 'departmentId', 1),
    );
  }

  @Get('academic-years')
  academicYears(): Promise<AcademicOptionResponse[]> {
    return this.service.academicYears();
  }
}
