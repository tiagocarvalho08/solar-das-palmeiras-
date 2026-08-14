import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn } from 'typeorm';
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

    @ApiProperty()
    @Column({ type: 'varchar', length: 100, unique: true, nullable: true })
    key: string;

    @ApiProperty()
    @Column({ type: 'int', default: 0 })
    order: number;

    @ApiProperty()
    @Column({ type: 'boolean', default: true })
    is_active: boolean;

    @CreateDateColumn({ type: 'timestamptz' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updated_at: Date;

    @DeleteDateColumn({ type: 'timestamptz' })
    deleted_at: Date;

    @ManyToOne(() => DumontStep, { nullable: true })
    @JoinColumn({ name: 'predecessor_id' })
    predecessor: DumontStep;
}
