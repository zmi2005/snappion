import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SnappionController } from './snappion.controller';
import { SnappionService } from './snappion.service';

@Module({
  imports: [AuthModule],
  controllers: [SnappionController],
  providers: [SnappionService],
})
export class SnappionModule {}
