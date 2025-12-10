
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

export enum AuditEntryType {
    DATA_CHANGE = 'DATA_CHANGE',
    EVENT = 'EVENT',
}

@Entity('audit_entry')
export class AuditEntry {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 50 })
    @Index()
    entry_type: AuditEntryType;

    @Column({ type: 'varchar', length: 100, nullable: true })
    @Index()
    table_name: string | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    @Index()
    record_id: string | null;

    @Column({ type: 'varchar', length: 100 })
    @Index()
    operation: string;

    @CreateDateColumn({ type: 'timestamptz' })
    @Index()
    timestamp_utc: Date;

    @Column({ type: 'varchar', length: 100, nullable: true })
    user_id: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    user_name: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    user_email: string | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    module_name: string | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    correlation_id: string | null;

    @Column({ type: 'jsonb', nullable: true })
    detail: any;
}
