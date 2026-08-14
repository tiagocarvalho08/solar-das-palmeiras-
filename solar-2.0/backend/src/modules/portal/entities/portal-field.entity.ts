import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { PortalSession } from './portal-session.entity';

export enum PortalFieldType {
    TEXT = 'TEXT',
    IMAGE = 'IMAGE',
    ROUTE = 'ROUTE',
    COLOR = 'COLOR',
    FONT = 'FONT',
    JSON = 'JSON',
    BOOLEAN = 'BOOLEAN',
    HTML = 'HTML'
}

@Entity('fields_portal_')
export class PortalField {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    session_id: string;

    @ManyToOne(() => PortalSession, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'session_id' })
    session: PortalSession;

    @Column()
    field_key: string;

    @Column({
        type: 'enum',
        enum: PortalFieldType,
        default: PortalFieldType.TEXT
    })
    field_type: PortalFieldType;

    @Column({ type: 'text', nullable: true })
    text_value: string;

    @Column({ type: 'uuid', nullable: true })
    image_id: string;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;
}
