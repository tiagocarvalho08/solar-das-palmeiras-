import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrganizationalUnit } from './organizational-unit.entity';
import { OrganizationalUnitService } from './organizational-unit.service';
import { OrganizationalUnitController } from './organizational-unit.controller';
import { User } from '../users/user.entity';
import { OrganizationalUnitManagerHistory } from './organizational-unit-manager-history.entity';

@Module({
    imports: [TypeOrmModule.forFeature([OrganizationalUnit, User, OrganizationalUnitManagerHistory])],
    controllers: [OrganizationalUnitController],
    providers: [OrganizationalUnitService],
    exports: [OrganizationalUnitService],
})
export class OrganizationalUnitModule { }
