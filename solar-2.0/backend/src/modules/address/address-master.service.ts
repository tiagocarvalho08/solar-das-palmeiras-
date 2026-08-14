/** Última modificação: 2026-04-29 15:50 */
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AddressMaster } from './address-master.entity';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';

@Injectable()
export class AddressMasterService {
    private readonly logger = new Logger(AddressMasterService.name);

    constructor(
        @InjectRepository(AddressMaster)
        private addressMasterRepository: Repository<AddressMaster>,
    ) { }

    async findByCep(cep: string, fallbackData?: { logradouro?: string, bairro?: string, cidade?: string, estado?: string }): Promise<AddressMaster> {
        const normalizedCep = this.normalizeCep(cep);
        let address = await this.addressMasterRepository.findOne({
            where: { cep: normalizedCep, ativo: true },
        });

        if (!address) {
            this.logger.log(`CEP ${normalizedCep} not found in database. Searching BrasilAPI...`);
            try {
                const axios = require('axios');
                const response = await axios.get(`https://brasilapi.com.br/api/cep/v1/${normalizedCep}`);
                const data = response.data;

                if (data && data.cep) {
                    address = this.addressMasterRepository.create({
                        cep: normalizedCep,
                        logradouro: data.street || fallbackData?.logradouro || 'Não informado',
                        bairro: data.neighborhood || fallbackData?.bairro || 'Não informado',
                        cidade: data.city || fallbackData?.cidade || 'Não informado',
                        estado: data.state || fallbackData?.estado || 'XX',
                        pais: 'Brasil',
                        origem: 'BrasilAPI',
                        ativo: true
                    });
                    address = await this.addressMasterRepository.save(address);
                }
            } catch (err) {
                this.logger.warn(`Failed to fetch CEP ${normalizedCep} from BrasilAPI: ${err.message}`);
            }
        }

        // Se a BrasilAPI falhar ou retornar vazio, MAS temos dados informados pelo participante
        if (!address && fallbackData?.logradouro) {
            this.logger.log(`Creating AddressMaster from fallback participant data for CEP ${normalizedCep}`);
            address = this.addressMasterRepository.create({
                cep: normalizedCep,
                logradouro: fallbackData.logradouro,
                bairro: fallbackData.bairro || 'Não informado',
                cidade: fallbackData.cidade || 'Não informado',
                estado: fallbackData.estado || 'XX',
                pais: 'Brasil',
                origem: 'UserFallback',
                ativo: true
            });
            address = await this.addressMasterRepository.save(address);
        }

        // Se ainda assim não temos address, criamos um registro de emergência vazio
        if (!address) {
            this.logger.log(`Creating emergency fallback AddressMaster for CEP ${normalizedCep}`);
            address = this.addressMasterRepository.create({
                cep: normalizedCep,
                logradouro: fallbackData?.logradouro || 'Não informado',
                bairro: fallbackData?.bairro || 'Não informado',
                cidade: fallbackData?.cidade || 'Não informado',
                estado: fallbackData?.estado || 'XX',
                pais: 'Brasil',
                origem: 'Emergency',
                ativo: true
            });
            address = await this.addressMasterRepository.save(address);
        }

        return address;
    }

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<AddressMaster>> {
        const { page = 1, limit = 20, q, filters, sort, order = Order.ASC } = paginationDto;

        const qb = this.addressMasterRepository.createQueryBuilder('master');

        // Manual generic search mapping
        // Previous logic: search -> logradouro, bairro, cidade
        // cep -> cep
        // active -> ativo

        const search = q;
        const cep = filters?.cep;

        TypeORMQueryBuilder.applyFilters(qb, filters);

        if (search) {
            qb.andWhere('(master.logradouro ILIKE :search OR master.bairro ILIKE :search OR master.cidade ILIKE :search)', { search: `%${search}%` });
        }

        if (cep) {
            // If cep passed as filter, specific handling (normalization)
            qb.andWhere('master.cep = :cep', { cep: this.normalizeCep(cep) });
        }

        if (sort) {
            qb.orderBy(`master.${sort}`, order);
        } else {
            qb.orderBy('master.logradouro', 'ASC'); // Default sort usually by street name for Address Master
        }

        qb.skip((page - 1) * limit).take(limit);

        const [data, total] = await qb.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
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

            let batch: any[] = [];
            const BATCH_SIZE = 1000;

            for (let i = 0; i < dataLines.length; i++) {
                const line = dataLines[i].trim();
                if (!line) continue;

                const cols = line.split(/[;,]/).map(c => c.trim());

                if (cols.length < 5) {
                    errors.push({ line: i + 2, reason: 'Insufficient columns' });
                    continue;
                }

                const rawCep = cols[idxCep];
                if (!rawCep || rawCep.length < 8) {
                    errors.push({ line: i + 2, reason: 'Invalid CEP' });
                    continue;
                }

                batch.push({
                    cep: this.normalizeCep(rawCep),
                    logradouro: cols[idxLog],
                    bairro: cols[idxBairro],
                    cidade: cols[idxCidade],
                    estado: cols[idxEstado],
                    pais: idxPais > -1 ? cols[idxPais] : 'Brasil',
                    origem: 'Arquivo CSV',
                    ativo: true
                });

                if (batch.length >= BATCH_SIZE) {
                    try {
                        await this.addressMasterRepository.createQueryBuilder()
                            .insert()
                            .into(AddressMaster)
                            .values(batch)
                            .execute();
                        insertedCount += batch.length;
                    } catch (err) {
                        errors.push({ line: i, reason: `Batch insert failed: ${err.message}` });
                    }
                    batch = [];
                }
            }

            if (batch.length > 0) {
                try {
                    await this.addressMasterRepository.createQueryBuilder()
                        .insert()
                        .into(AddressMaster)
                        .values(batch)
                        .execute();
                    insertedCount += batch.length;
                } catch (err) {
                    errors.push({ line: 'end', reason: `Final batch failed: ${err.message}` });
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
