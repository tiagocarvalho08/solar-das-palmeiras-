import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('email_logs')
export class EmailLog {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    recipient: string;

    @Column()
    subject: string;

    @Column()
    status: string; // 'PENDING', 'SENT', 'ERROR', 'WAITING', 'DELIVERED', 'BOUNCED', 'COMPLAINED'

    @Column({ nullable: true })
    provider: string;

    @Column({ name: 'provider_email_id', nullable: true })
    providerEmailId: string;

    @Column({ type: 'text', nullable: true, name: 'error_message' })
    errorMessage: string;

    @Column({ type: 'jsonb', nullable: true })
    metadata: any;

    @Column({ name: 'module_origin', nullable: true })
    moduleOrigin: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @Column({ name: 'updated_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
    updatedAt: Date;

    @Column({ name: 'sent_at', nullable: true })
    sentAt: Date;
}
