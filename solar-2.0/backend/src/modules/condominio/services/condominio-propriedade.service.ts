import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CondominioPropriedade } from '../entities/condominio-propriedade.entity';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class CondominioPropriedadeService {
    constructor(
        @InjectRepository(CondominioPropriedade)
        private readonly propriedadeRepo: Repository<CondominioPropriedade>,
        private readonly auditService: AuditService
    ) {}

    async findActive(): Promise<CondominioPropriedade> {
        let prop = await this.propriedadeRepo.findOne({ where: { name: 'Solar das Palmeiras' } });
        if (!prop) {
            prop = this.propriedadeRepo.create({
                name: 'Solar das Palmeiras',
                calendarBadgeColor: '#10B981',
                defaultDailyRate: 480.00,
                cleaningFee: 150.00,
                maxCapacity: 14,
                contractPdfUrl: 'https://solardaspalmeiras.com.br/contratos/Modelo_Contrato_Solar_das_Palmeiras.pdf',
                wifiNetwork: 'Solar das Palmeiras',
                wifiPassword: 'SolarPalmeiras2026',
                checkInTime: '14:00',
                checkOutTime: '12:00',
                guestMustBring: '• Roupa de cama (lençóis e fronhas)\n• Toalhas de banho e piscina\n• Produtos de higiene pessoal e repelente',
                houseRules: '1. Proibido som alto após as 22h (Lei do Silêncio).\n2. Manter a área da piscina limpa.\n3. Proibido fumar no interior das suítes.',
                authorizedUsers: ['Tiago Carvalho', 'Ana Silva', 'Carlos Souza']
            });
            await this.propriedadeRepo.save(prop);
        }
        return prop;
    }

    async update(id: string, dto: Partial<CondominioPropriedade>): Promise<CondominioPropriedade> {
        const prop = await this.propriedadeRepo.findOne({ where: { id } });
        if (!prop) {
            throw new NotFoundException(`Propriedade com ID ${id} não encontrada`);
        }
        Object.assign(prop, dto);
        const updated = await this.propriedadeRepo.save(prop);
        await this.auditService.registerEvent({
            operation: 'CONDOMINIO_PROPRIEDADE_UPDATE',
            moduleName: 'condominio',
            detail: { table: 'condominio_propriedades', recordId: id, name: updated.name }
        });
        return updated;
    }
}
