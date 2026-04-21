import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('dumont_step')
export class DumontStep {
    @ApiProperty()
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 255 })
    title: string;

    @ApiProperty()
    @Column({ type: 'text', nullable: true })
    start_message: string;

    @ApiProperty()
    @Column({ type: 'text', nullable: true })
    end_message: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 100 })
    executor_class: string;

    @ApiProperty()
    @Column({ type: 'uuid', nullable: true })
    predecessor_id: string;

    @ApiProperty()
    @Column({ type: 'text', nullable: true })
    manual_md: string;

    @ApiProperty()
    @Column({ type: 'boolean', default: false })
    is_generic: boolean;

    @CreateDateColumn({ type: 'timestamptz' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updated_at: Date;

    @ManyToOne(() => DumontStep, { nullable: true })
    @JoinColumn({ name: 'predecessor_id' })
    predecessor: DumontStep;
}
