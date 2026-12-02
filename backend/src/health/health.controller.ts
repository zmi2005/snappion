
import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  checkHealth() {
    return {
      status: 'ok',
      service: 'snappion-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
