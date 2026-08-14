import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { PortalPage } from './portal-page.entity';

@Entity('history_portal_')
export class PortalHistory {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    page_id: string;

    @ManyToOne(() => PortalPage, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'page_id' })
    page: PortalPage;

    @Column()
    version_number: number;

    @Column()
    created_by_user_id: string;

    @Column({ nullable: true })
    created_by_user_name: string;

    @CreateDateColumn()
    created_at: Date;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'text', nullable: true }) // Using text for compatibility, ideally jsonb
    snapshot: string; // JSON stringified
}
