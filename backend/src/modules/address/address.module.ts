import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AddressMaster } from './address-master.entity';
import { Address } from './address.entity';
import { AddressMasterService } from './address-master.service';
import { AddressService } from './address.service';
import { AddressMasterController } from './address-master.controller';
import { AddressController } from './address.controller';

@Module({
    imports: [TypeOrmModule.forFeature([AddressMaster, Address])],
    controllers: [AddressMasterController, AddressController],
    providers: [AddressMasterService, AddressService],
    exports: [AddressService, AddressMasterService],
})
export class AddressModule { }
