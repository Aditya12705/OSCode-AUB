import { Controller, Get } from '@nestjs/common';
import { Roles } from '../auth/decorators.js';
import {
  AdminMetricsResponse,
  AdminMetricsService,
} from './admin-metrics.service.js';

@Roles('ADMIN')
@Controller('api/admin/metrics')
export class AdminMetricsController {
  constructor(private readonly service: AdminMetricsService) {}

  @Get()
  getMetrics(): Promise<AdminMetricsResponse> {
    return this.service.getMetrics();
  }
}
