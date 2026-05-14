import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Learning')
@Controller('learning')
export class LearningController {
  @Get('health')
  @ApiOperation({ summary: 'Verifica o status do módulo Learning' })
  getHealth() {
    return { status: 'ok', module: 'learning' };
  }
}
