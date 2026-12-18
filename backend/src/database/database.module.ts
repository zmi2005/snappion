import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { ReadyController } from './ready.controller';

@Global()
@Module({
  controllers: [ReadyController],
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
