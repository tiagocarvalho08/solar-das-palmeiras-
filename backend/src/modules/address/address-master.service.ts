import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AddressMaster } from './address-master.entity';

@Injectable()
export class AddressMasterService {
    private readonly logger = new Logger(AddressMasterService.name);

    constructor(
        @InjectRepository(AddressMaster)
        private addressMasterRepository: Repository<AddressMaster>,
    ) { }

    async findByCep(cep: string): Promise<AddressMaster> {
        const normalizedCep = this.normalizeCep(cep);
        const address = await this.addressMasterRepository.findOne({
            where: { cep: normalizedCep, ativo: true },
        });

        if (!address) {
            throw new NotFoundException(`Address Master not found for CEP: ${cep}`);
        }

        return address;
    }

    async findAll(page = 1, limit = 20, search?: string, cep?: string, active?: string) {
        const qb = this.addressMasterRepository.createQueryBuilder('master');

        if (search) {
            qb.andWhere('(master.logradouro ILIKE :search OR master.bairro ILIKE :search OR master.cidade ILIKE :search)', { search: `%${search}%` });
        }

        if (cep) {
            qb.andWhere('master.cep = :cep', { cep: this.normalizeCep(cep) });
        }

        if (active !== undefined && active !== 'all') {
            qb.andWhere('master.ativo = :active', { active: active === 'true' });
        }

        qb.skip((page - 1) * limit).take(limit);

        const [items, total] = await qb.getManyAndCount();

        return {
            items,
            meta: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            },
        };
    }

    async importCsv(fileBuffer: Buffer): Promise<any> {
        try {
            const content = fileBuffer.toString('utf-8');
            const lines = content.split(/\r?\n/);

            // Basic CSV parsing (assuming headers in first row: cep,logradouro,bairro,cidade,estado,pais)
            const headers = lines[0].toLowerCase().split(/[;,]/).map(h => h.trim());
            const dataLines = lines.slice(1);

            let insertedCount = 0;
            const errors: any[] = [];

            // Helper to get index
            const getIdx = (name: string) => headers.indexOf(name);

            const idxCep = getIdx('cep');
            const idxLog = getIdx('logradouro');
            const idxBairro = getIdx('bairro');
            const idxCidade = getIdx('cidade');
            const idxEstado = getIdx('estado');
            const idxPais = getIdx('pais'); // Optional

            if (idxCep === -1 || idxLog === -1 || idxBairro === -1 || idxCidade === -1 || idxEstado === -1) {
                return { error: 'Missing required columns in CSV header (cep, logradouro, bairro, cidade, estado)' };
            }

            for (let i = 0; i < dataLines.length; i++) {
                const line = dataLines[i].trim();
                if (!line) continue;

                // Split by comma or semicolon, respecting simple cases
                const cols = line.split(/[;,]/).map(c => c.trim());

                // Validation
                if (cols.length < 5) { // At least required fields
                    errors.push({ line: i + 2, reason: 'Insufficient columns' });
                    continue;
                }

                const rawCep = cols[idxCep];
                if (!rawCep || rawCep.length < 8) {
                    errors.push({ line: i + 2, reason: 'Invalid CEP' });
                    continue;
                }

                try {
                    const newEntry = this.addressMasterRepository.create({
                        cep: this.normalizeCep(rawCep),
                        logradouro: cols[idxLog],
                        bairro: cols[idxBairro],
                        cidade: cols[idxCidade],
                        estado: cols[idxEstado],
                        pais: idxPais > -1 ? cols[idxPais] : 'Brasil',
                        ativo: true
                    });

                    // Simple insert (could be bulk in real scenario)
                    await this.addressMasterRepository.save(newEntry);
                    insertedCount++;
                } catch (err) {
                    errors.push({ line: i + 2, reason: err.message });
                }
            }

            return {
                totalRows: dataLines.length,
                importedRows: insertedCount,
                errors
            };

        } catch (error) {
            this.logger.error('Failed to import CSV', error);
            throw new Error('Failed to process CSV file');
        }
    }

    private normalizeCep(cep: string): string {
        return cep.replace(/\D/g, ''); // Remove non-digits
    }
}
