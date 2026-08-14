import { Entity, Column, PrimaryColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('permissions_settings')
export class PermissionSetting extends BaseEntity {
    @PrimaryColumn()
    key: string;

    @Column({ type: 'text', nullable: true })
    value: string;
}
