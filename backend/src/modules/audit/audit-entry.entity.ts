import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export enum AuditEntryType {
    DATA_CHANGE = 'DATA_CHANGE',
    EVENT = 'EVENT',
}

@Entity('audit_entry')
export class AuditEntry {
    @ApiProperty({ description: 'ID único do registro de auditoria' })
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty({ description: 'Tipo de entrada (Mudança de Dados ou Evento)', enum: AuditEntryType })
    @Column({ type: 'varchar', length: 50 })
    @Index()
    entry_type: AuditEntryType;

    @ApiProperty({ description: 'Nome da tabela afetada (se aplicável)', required: false })
    @Column({ type: 'varchar', length: 100, nullable: true })
    @Index()
    table_name: string | null;

    @ApiProperty({ description: 'ID do registro afetado (se aplicável)', required: false })
    @Column({ type: 'varchar', length: 100, nullable: true })
    @Index()
    record_id: string | null;

    @ApiProperty({ description: 'Operação realizada (ex: CREATE, UPDATE)' })
    @Column({ type: 'varchar', length: 100 })
    @Index()
    operation: string;

    @ApiProperty({ description: 'Data e hora da operação (UTC)' })
    @CreateDateColumn({ type: 'timestamptz' })
    @Index()
    timestamp_utc: Date;

    @ApiProperty({ description: 'ID do usuário que realizou a ação', required: false })
    @Column({ type: 'varchar', length: 100, nullable: true })
    user_id: string | null;

    @ApiProperty({ description: 'Nome do usuário', required: false })
    @Column({ type: 'varchar', length: 255, nullable: true })
    user_name: string | null;

    @ApiProperty({ description: 'Email do usuário', required: false })
    @Column({ type: 'varchar', length: 255, nullable: true })
    user_email: string | null;

    @ApiProperty({ description: 'Nome do módulo de origem', required: false })
    @Column({ type: 'varchar', length: 100, nullable: true })
    module_name: string | null;

    @ApiProperty({ description: 'ID de correlação para rastrear transações', required: false })
    @Column({ type: 'varchar', length: 100, nullable: true })
    correlation_id: string | null;

    @ApiProperty({ description: 'Detalhes adicionais do evento (JSON)', required: false })
    @Column({ type: 'jsonb', nullable: true })
    detail: any;
}
