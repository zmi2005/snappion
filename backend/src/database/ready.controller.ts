import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Controller('ready')
export class ReadyController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async ready() {
    await this.db.query('select 1 as ok');
    return { status: 'ok', database: 'postgres' };
  }
}
