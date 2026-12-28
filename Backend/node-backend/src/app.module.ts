import { QuizController, QuizAdminController } from './quiz/quiz.controller.js';
import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { HealthController } from './health/health.controller.js';
import { StorageModule } from './storage/storage.module.js';
import { TeamMembersModule } from './team-members/team-members.module.js';
import { UsersModule } from './users/users.module.js';
import { AcademicOptionsModule } from './academic-options/academic-options.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { EventsModule } from './events/events.module.js';
import { RegistrationsModule } from './registrations/registrations.module.js';
import { AdminUsersModule } from './admin-users/admin-users.module.js';
import { AdminEventsModule } from './admin-events/admin-events.module.js';
import { AdminSpeakersModule } from './admin-speakers/admin-speakers.module.js';
import { AdminRegistrationsModule } from './admin-registrations/admin-registrations.module.js';
import { AdminProfilesModule } from './admin-profiles/admin-profiles.module.js';
import { AttendanceModule } from './attendance/attendance.module.js';
import { SchedulerModule } from './scheduler/scheduler.module.js';
import { NotFoundModule } from './common/not-found.module.js';
import { GalleryModule } from './gallery/gallery.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { AdminMetricsModule } from './admin-metrics/admin-metrics.module.js';

@Module({
  imports: [PrismaModule, AuthModule, StorageModule, TeamMembersModule, UsersModule, AcademicOptionsModule, ProfilesModule, EventsModule, RegistrationsModule, AdminUsersModule, AdminEventsModule, AdminSpeakersModule, AdminRegistrationsModule, AdminProfilesModule, AttendanceModule, SchedulerModule, GalleryModule, ProjectsModule, AdminMetricsModule, NotFoundModule],
  controllers: [HealthController, QuizAdminController, QuizController],
})
export class AppModule {}
