import { Controller, Get, Patch, Param, Body, NotFoundException, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CampaignGoal, ConfirmationStatus } from './entities/campaign-goal.entity';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AuditService } from '../audit/audit.service';
import { Public } from '../auth/public.decorator';

@ApiTags('Campanhas - Confirmação')
@Controller('campaigns/confirm')
export class CampaignConfirmationController {
    constructor(
        @InjectRepository(CampaignGoal)
        private readonly goalRepository: Repository<CampaignGoal>,
        private readonly httpService: HttpService,
        private readonly auditService: AuditService,
    ) { }

    @Public()
    @Get(':token')
    @ApiOperation({ summary: 'Obter dados para confirmação', description: 'Retorna nome e código do participante associado ao token.' })
    async getConfirmationData(@Param('token') token: string) {
        const participant = await this.goalRepository.findOne({
            where: { confirmationToken: token },
            relations: ['address']
        });

        if (!participant) throw new NotFoundException('Link de confirmação inválido ou expirado.');

        return {
            participantCode: participant.participantCode,
            participantName: participant.participantName,
            email: participant.email,
            phoneNumber: participant.phoneNumber,
            address: participant.address,
            status: participant.confirmationStatus
        };
    }

    @Public()
    @Patch(':token')
    @ApiOperation({ summary: 'Confirmar dados do participante', description: 'Atualiza o telefone e preenche/vincula o endereço do participante.' })
    async confirmData(
        @Param('token') token: string,
        @Body() body: {
            phoneNumber: string;
            address: {
                cep: string;
                logradouro: string;
                numero: string;
                complemento?: string;
                bairro: string;
                cidade: string;
                estado: string;
            }
        }
    ) {
        const participant = await this.goalRepository.findOne({ where: { confirmationToken: token } });
        if (!participant) throw new NotFoundException('Link de confirmação inválido.');

        const baseURL = process.env.BACKEND_INTERNAL_URL || 'http://localhost:3000';

        // 1. Persistir endereço via API do módulo Address (Isolamento Modular)
        // Primeiro resolvemos o AddressMaster ou criamos um novo se necessário (lógica simplificada aqui chamando o AddressService via API)
        try {
            // Em um cenário real, o módulo address teria um endpoint para "resolver ou criar" 
            // Aqui vamos simular a criação/vínculo simplificado via API

            // 1.a Buscar AddressMaster pelo CEP
            const masterResp = await firstValueFrom(this.httpService.get(`${baseURL}/api/v1/addresses/masters`, {
                params: { q: body.address.cep, limit: 1 }
            }));

            let masterId = masterResp.data?.data?.[0]?.id;

            if (!masterId) {
                // Criar Master se não existir
                const newMaster = await firstValueFrom(this.httpService.post(`${baseURL}/api/v1/addresses/masters`, {
                    cep: body.address.cep,
                    logradouro: body.address.logradouro,
                    bairro: body.address.bairro,
                    cidade: body.address.cidade,
                    estado: body.address.estado
                }));
                masterId = newMaster.data.id;
            }

            // 1.b Criar Address vinculado ao Master
            const addressResp = await firstValueFrom(this.httpService.post(`${baseURL}/api/v1/addresses`, {
                addressMasterId: masterId,
                numero: body.address.numero,
                complemento: body.address.complemento
            }));

            // 2. Atualizar Participante
            participant.phoneNumber = body.phoneNumber;
            participant.addressId = addressResp.data.id;
            participant.confirmationStatus = ConfirmationStatus.CONFIRMADO;
            participant.confirmedAt = new Date();

            await this.goalRepository.save(participant);

            // 3. Auditoria
            await this.auditService.registerEvent({
                operation: 'CAMPAIGN_PARTICIPANT_CONFIRMED',
                moduleName: 'campaigns',
                detail: {
                    goalId: participant.id,
                    participantCode: participant.participantCode,
                },
            });

            return { message: 'Dados confirmados com sucesso.' };

        } catch (err) {
            throw new BadRequestException(`Erro ao processar endereço: ${err.message}`);
        }
    }
}
