import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { DumontChatMessage } from './dumont-chat-message.entity';
import { DumontStepExecution } from './dumont-step-execution.entity';
import { DumontAccount } from './dumont-account.entity';

export enum WorkflowStatus {
    PENDING = 'PENDING',
    RUNNING = 'RUNNING',
    COMPLETED = 'COMPLETED',
    CANCELLED = 'CANCELLED',
}

@Entity('dumont_workflow')
export class DumontWorkflow {
    @ApiProperty()
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 255 })
    title: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 100, nullable: true })
    user_id: string;

    @ApiProperty({ enum: WorkflowStatus })
    @Column({ type: 'varchar', length: 50, default: WorkflowStatus.PENDING })
    status: WorkflowStatus;

    @ApiProperty()
    @Column({ type: 'uuid', nullable: true })
    current_step_id: string | null;

    @ApiProperty()
    @Column({ type: 'jsonb', nullable: true })
    context: any;

    @CreateDateColumn({ type: 'timestamptz' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updated_at: Date;

    @ApiProperty()
    @Column({ type: 'boolean', default: false })
    is_deleted: boolean;

    @ApiProperty({ description: 'ID da conta vinculada ao workflow', required: false })
    @Column({ type: 'uuid', nullable: true, name: 'account_id' })
    account_id: string | null;

    @ManyToOne(() => DumontAccount, (account) => account.workflows)
    @JoinColumn({ name: 'account_id' })
    account: DumontAccount;

    @OneToMany(() => DumontChatMessage, (message) => message.workflow)
    messages: DumontChatMessage[];

    @OneToMany(() => DumontStepExecution, (execution) => execution.workflow)
    step_executions: DumontStepExecution[];
}
