import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from './address.entity';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import { AddressMaster } from './address-master.entity';

@Injectable()
export class AddressService {
    constructor(
        @InjectRepository(Address)
        private addressRepository: Repository<Address>,
        @InjectRepository(AddressMaster)
        private addressMasterRepository: Repository<AddressMaster>,
    ) { }

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<Address>> {
        const { page = 1, limit = 20, q, filters, sort, order = Order.ASC } = paginationDto;

        const qb = this.addressRepository.createQueryBuilder('address');
        qb.leftJoinAndSelect('address.master', 'master');

        TypeORMQueryBuilder.applyFilters(qb, filters);

        if (q) {
            qb.andWhere('(address.numero ILIKE :q OR address.complemento ILIKE :q OR address.apelido ILIKE :q)', { q: `%${q}%` });
        }

        if (sort) {
            qb.orderBy(`address.${sort}`, order);
        } else {
            qb.orderBy('address.created_at', 'DESC');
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

    async findOne(id: string): Promise<Address> {
        const address = await this.addressRepository.findOne({
            where: { id },
            relations: ['master'],
        });

        if (!address) {
            throw new NotFoundException(`Address not found: ${id}`);
        }

        return address;
    }

    async create(data: { addressMasterId?: string; numero: string; complemento?: string; apelido?: string, manualData?: any }): Promise<Address> {
        let masterId = data.addressMasterId;

        if (data.manualData) {
            // Check if this manual CEP already exists to avoid duplication if possible 
            // but usually if it's manual, we create a new one to be safe as per user request
            const newMaster = this.addressMasterRepository.create({
                cep: data.manualData.cep,
                logradouro: data.manualData.logradouro,
                bairro: data.manualData.bairro,
                cidade: data.manualData.cidade,
                estado: data.manualData.estado,
                pais: 'Brasil',
                ativo: true,
            });
            const savedMaster = await this.addressMasterRepository.save(newMaster);
            masterId = savedMaster.id;
        }

        if (!masterId) {
            throw new BadRequestException('Address Master ID or Manual Data is required');
        }

        const master = await this.addressMasterRepository.findOne({ where: { id: masterId, ativo: true } });

        if (!master) {
            throw new BadRequestException('Address Master not found or inactive');
        }

        const address = this.addressRepository.create({
            address_master_id: masterId,
            numero: data.numero,
            complemento: data.complemento,
            apelido: data.apelido,
            ativo: true,
        });

        return this.addressRepository.save(address);
    }

    async update(id: string, data: { addressMasterId?: string; numero?: string; complemento?: string; apelido?: string }): Promise<Address> {
        const address = await this.findOne(id);

        if (data.addressMasterId) {
            const master = await this.addressMasterRepository.findOne({ where: { id: data.addressMasterId, ativo: true } });
            if (!master) {
                throw new BadRequestException('Address Master not found or inactive');
            }
            address.address_master_id = data.addressMasterId;
        }

        if (data.numero !== undefined) address.numero = data.numero;
        if (data.complemento !== undefined) address.complemento = data.complemento;
        if (data.apelido !== undefined) address.apelido = data.apelido;

        return this.addressRepository.save(address);
    }

    async setStatus(id: string, active: boolean): Promise<Address> {
        const address = await this.findOne(id);
        address.ativo = active;
        return this.addressRepository.save(address);
    }
}
