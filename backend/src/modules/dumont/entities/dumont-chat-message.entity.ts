import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { DumontWorkflow } from './dumont-workflow.entity';

@Entity('dumont_chat_message')
export class DumontChatMessage {
    @ApiProperty()
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty()
    @Column({ type: 'uuid' })
    workflow_id: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 50 })
    sender: 'user' | 'bot';

    @ApiProperty()
    @Column({ type: 'text' })
    content: string;

    @ApiProperty()
    @Column({ type: 'jsonb', nullable: true })
    metadata: any;

    @CreateDateColumn({ type: 'timestamptz' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updated_at: Date;

    @ManyToOne(() => DumontWorkflow, (workflow) => workflow.messages)
    @JoinColumn({ name: 'workflow_id' })
    workflow: DumontWorkflow;
}
