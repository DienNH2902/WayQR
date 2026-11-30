import { Controller, Get, Module } from '@nestjs/common';
import { Public } from '../../common/decorators/auth.decorators';

@Public()
@Controller('health')
export class HealthController {
  @Get()
  check(): { status: 'ok'; time: string } {
    return { status: 'ok', time: new Date().toISOString() };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
