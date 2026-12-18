import { Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { SnappionModule } from './snappion/snappion.module';

@Module({
  imports: [HealthModule, DatabaseModule, AuthModule, SnappionModule, AdminModule],
})
export class AppModule {}
