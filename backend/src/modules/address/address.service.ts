import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from './address.entity';
import { AddressMaster } from './address-master.entity';

@Injectable()
export class AddressService {
    constructor(
        @InjectRepository(Address)
        private addressRepository: Repository<Address>,
        @InjectRepository(AddressMaster)
        private addressMasterRepository: Repository<AddressMaster>,
    ) { }

    async findAll(page = 1, limit = 20, active?: string) {
        const qb = this.addressRepository.createQueryBuilder('address');
        qb.leftJoinAndSelect('address.master', 'master');

        if (active !== undefined && active !== 'all') {
            qb.andWhere('address.ativo = :active', { active: active === 'true' });
        }

        qb.orderBy('address.created_at', 'DESC');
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

    async create(data: { addressMasterId: string; numero: string; complemento?: string; apelido?: string }): Promise<Address> {
        const master = await this.addressMasterRepository.findOne({ where: { id: data.addressMasterId, ativo: true } });

        if (!master) {
            throw new BadRequestException('Address Master not found or inactive');
        }

        const address = this.addressRepository.create({
            address_master_id: data.addressMasterId,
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
