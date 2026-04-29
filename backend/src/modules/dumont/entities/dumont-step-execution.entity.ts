import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { DumontWorkflow } from './dumont-workflow.entity';
import { DumontStep } from './dumont-step.entity';

export enum StepExecutionStatus {
    PENDING = 'PENDING',
    RUNNING = 'RUNNING',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED',
    CANCELLED = 'CANCELLED',
    SUSPENDED = 'SUSPENDED',
}

@Entity('dumont_step_execution')
export class DumontStepExecution {
    @ApiProperty()
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty()
    @Column({ type: 'uuid' })
    workflow_id: string;

    @ApiProperty()
    @Column({ type: 'uuid' })
    step_id: string;

    @ApiProperty({ enum: StepExecutionStatus })
    @Column({ type: 'varchar', length: 50, default: StepExecutionStatus.PENDING })
    status: StepExecutionStatus;

    @ApiProperty()
    @Column({ type: 'jsonb', nullable: true })
    input_data: any;

    @ApiProperty()
    @Column({ type: 'jsonb', nullable: true })
    output_data: any;

    @ApiProperty()
    @Column({ type: 'timestamptz', nullable: true })
    started_at: Date;

    @ApiProperty()
    @Column({ type: 'timestamptz', nullable: true })
    finished_at: Date;

    @CreateDateColumn({ type: 'timestamptz' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updated_at: Date;

    @ManyToOne(() => DumontWorkflow, (workflow) => workflow.step_executions)
    @JoinColumn({ name: 'workflow_id' })
    workflow: DumontWorkflow;

    @ManyToOne(() => DumontStep)
    @JoinColumn({ name: 'step_id' })
    step: DumontStep;
}
