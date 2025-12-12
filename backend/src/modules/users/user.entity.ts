import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { UserSocialLink } from './user-social-link.entity';

export enum UserStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    INVITED = 'INVITED',
}

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    // --- Personal Data ---
    @Column({ name: 'full_name' })
    fullName: string;

    @Column({ name: 'preferred_name' })
    preferredName: string;

    @Column({ name: 'personal_email' })
    personalEmail: string;

    @Column({ name: 'primary_phone' })
    primaryPhone: string;

    @Column({ name: 'corporate_email', nullable: true })
    corporateEmail?: string;

    @Column({ name: 'secondary_phone', nullable: true })
    secondaryPhone?: string;

    @Column({ name: 'document_id', nullable: true })
    documentId?: string;

    @Column({ name: 'date_of_birth', type: 'date', nullable: true })
    dateOfBirth?: string;

    @Column({ nullable: true })
    locale?: string;

    @Column({ nullable: true })
    timezone?: string;

    // --- Security ---
    @Column({ unique: true })
    username: string;

    @Column({ name: 'password_hash', select: false }) // Do not select by default
    passwordHash: string;

    @Column({ name: 'force_password_reset', default: false })
    forcePasswordReset: boolean;

    // --- Privacy ---
    @Column({ name: 'allow_profile_visibility', default: true })
    allowProfileVisibility: boolean;

    @Column({ name: 'allow_email_notifications', default: true })
    allowEmailNotifications: boolean;

    @Column({ name: 'allow_marketing_emails', default: false })
    allowMarketingEmails: boolean;

    // --- Organizational ---
    @Column({ name: 'organizational_unit_id' })
    organizationalUnitId: string;

    @Column({ name: 'employee_code', nullable: true })
    employeeCode?: string;

    @Column({ name: 'job_title', nullable: true })
    jobTitle?: string;

    @Column({ name: 'manager_user_id', nullable: true })
    managerUserId?: string;

    @Column({
        type: 'enum',
        enum: UserStatus,
        default: UserStatus.INVITED
    })
    status: UserStatus;

    // --- Social ---
    @OneToMany(() => UserSocialLink, (socialLink) => socialLink.user, { cascade: true, eager: true, orphanRemoval: true } as any)
    socialLinks: UserSocialLink[];

    // --- Bio ---
    @Column({ nullable: true, length: 2000 })
    bio?: string;

    @Column({ nullable: true })
    headline?: string;

    // --- Timestamps ---
    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
