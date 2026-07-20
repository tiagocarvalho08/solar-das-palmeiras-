import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { DumontAccount } from './dumont-account.entity';

export enum StatementEntryStatus {
    DELIVERED = 'DELIVERED',
    PENDING_APPROVAL = 'PENDING_APPROVAL',
    IN_PROGRESS = 'IN_PROGRESS',
    BACKLOG = 'BACKLOG',
    NOT_DELIVERED = 'NOT_DELIVERED',
}

@Entity('dumont_statement_entry')
export class DumontStatementEntry {
    @ApiProperty({ description: 'ID único do lançamento' })
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty({ description: 'ID da conta vinculada' })
    @Column({ type: 'uuid', name: 'account_id' })
    account_id: string;

    @ManyToOne(() => DumontAccount)
    @JoinColumn({ name: 'account_id' })
    account: DumontAccount;

    @ApiProperty({ description: 'Nome da funcionalidade' })
    @Column({ type: 'varchar', length: 255 })
    functionality_name: string;

    @ApiProperty({ description: 'Status do lançamento', enum: StatementEntryStatus })
    @Column({ type: 'varchar', length: 50 })
    status: string;

    @ApiProperty({ description: 'Quantidade de créditos consumidos' })
    @Column({ type: 'int', default: 0 })
    credits_consumed: number;

    @ApiProperty({ description: 'Texto detalhado do lançamento' })
    @Column({ type: 'text' })
    detailed_text: string;

    @ApiProperty({ description: 'Resumo da entrega', required: false })
    @Column({ type: 'text', nullable: true })
    delivery_summary: string | null;

    @ApiProperty({ description: 'Justificativa do consumo de créditos', required: false })
    @Column({ type: 'text', nullable: true })
    credits_justification: string | null;

    @ApiProperty({ description: 'Observações adicionais', required: false })
    @Column({ type: 'text', nullable: true })
    observations: string | null;

    @ApiProperty({ description: 'ID do usuário responsável pela criação' })
    @Column({ type: 'uuid', name: 'created_by_user_id' })
    created_by_user_id: string;

    @CreateDateColumn({ type: 'timestamptz' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updated_at: Date;
}
