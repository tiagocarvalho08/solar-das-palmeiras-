import { Controller, Post, Body, Param, Version, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DumontOrchestratorService } from './dumont.orchestrator.service';
import { AuditService } from '../audit/audit.service';

@ApiTags('Dumont External')
@ApiBearerAuth()
@Controller('external/dumont')
export class DumontExternalController {
    constructor(
        private readonly orchestrator: DumontOrchestratorService,
        private readonly auditService: AuditService,
    ) {}

    @Version('2')
    @Post('workflow/:workflowId/step')
    @ApiOperation({ summary: 'Altera o step atual de um workflow (Transição forçada externa)' })
    async jumpToStep(
        @Param('workflowId') workflowId: string,
        @Body() body: { stepId: string; reason?: string },
        @Req() req: any,
    ) {
        const reason = body.reason || 'Transição solicitada via API externa';
        
        await this.orchestrator.jumpToStep(workflowId, body.stepId, reason);

        // Registrar na auditoria
        await this.auditService.registerEvent({
            operation: 'DUMONT_EXTERNAL_JUMP_STEP',
            moduleName: 'Dumont',
            user: {
                id: req.user?.id || 'external-client',
                name: req.user?.name || 'Client Externo',
            },
            detail: {
                workflowId,
                targetStepId: body.stepId,
                reason,
            }
        });

        return { success: true, message: `Workflow movido para o step ${body.stepId}` };
    }
}
