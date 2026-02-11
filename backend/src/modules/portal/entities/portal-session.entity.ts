import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, DeleteDateColumn } from 'typeorm';
import { PortalPage } from './portal-page.entity';

@Entity('sessions_portal_')
export class PortalSession {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    page_id: string;

    @ManyToOne(() => PortalPage, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'page_id' })
    page: PortalPage;

    @Column()
    session_type: string;

    @Column({ nullable: true })
    anchor_id: string;

    @Column({ default: 0 })
    order_index: number;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;

    @DeleteDateColumn()
    deleted_at: Date | null;
}
