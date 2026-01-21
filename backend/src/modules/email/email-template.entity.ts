import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { EmailHeader } from './email-header.entity';
import { EmailFooter } from './email-footer.entity';

@Entity('email_templates')
export class EmailTemplate {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    name: string;

    @Column()
    subject: string;

    @Column({ type: 'text' })
    body: string;

    @Column({ default: 'pt-BR' })
    language: string;

    @Column({ default: true })
    active: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => EmailHeader, { nullable: true })
    @JoinColumn({ name: 'header_id' })
    header: EmailHeader;

    @Column({ name: 'header_id', nullable: true })
    headerId: string;

    @ManyToOne(() => EmailFooter, { nullable: true })
    @JoinColumn({ name: 'footer_id' })
    footer: EmailFooter;

    @Column({ name: 'footer_id', nullable: true })
    footerId: string;
}
