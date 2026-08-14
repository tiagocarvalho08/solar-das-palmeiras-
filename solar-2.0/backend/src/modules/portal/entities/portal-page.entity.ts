import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum PortalPageStatus {
    DRAFT = 'DRAFT',
    PUBLISHED = 'PUBLISHED'
}

@Entity('pages_portal_')
export class PortalPage {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    slug: string;

    @Column()
    title: string;

    @Column({
        type: 'enum',
        enum: PortalPageStatus,
        default: PortalPageStatus.DRAFT
    })
    status: PortalPageStatus;

    @Column({ default: false })
    is_public: boolean;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;
}
