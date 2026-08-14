
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { AuditEntry } from './audit-entry.entity';

@Entity('audit_entry_field')
export class AuditEntryField {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'uuid' })
    audit_entry_id: string;

    @ManyToOne(() => AuditEntry, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'audit_entry_id' })
    auditEntry: AuditEntry;

    @Column({ type: 'varchar', length: 100 })
    field_name: string;

    @Column({ type: 'jsonb', nullable: true })
    old_value: any;

    @Column({ type: 'jsonb', nullable: true })
    new_value: any;
}
