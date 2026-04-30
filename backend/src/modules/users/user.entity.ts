import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { OrganizationalUnit } from '../organizational-unit/organizational-unit.entity';

// Imports fixed
import { UserSocialLink } from './user-social-link.entity';
import { UserDependent } from './user-dependent.entity';

export enum UserStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    INVITED = 'INVITED',
}

import { BaseEntity } from '../../shared/base.entity';

@Entity('users_users')
export class User extends BaseEntity {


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

    @Column({ name: 'gender', type: 'varchar', length: 20, nullable: true })
    gender?: string;

    @Column({ name: 'shirt_size', type: 'varchar', length: 10, nullable: true })
    shirtSize?: string;

    @Column({ name: 'marital_status', type: 'varchar', length: 30, nullable: true })
    maritalStatus?: string;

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

    @Column({ name: 'mfa_enabled', default: false })
    mfaEnabled: boolean;

    @Column({ name: 'mfa_secret', nullable: true, select: false })
    mfaSecret?: string;

    @Column({ name: 'email_verified', default: false })
    emailVerified: boolean;

    @Column({ name: 'email_verification_token', nullable: true, select: false })
    emailVerificationToken?: string;

    @Column({ name: 'password_updated_at', type: 'timestamp', nullable: true })
    passwordUpdatedAt?: Date;

    @Column({ name: 'password_change_token', type: 'varchar', nullable: true, select: false })
    passwordChangeToken?: string | null;

    @Column({ name: 'password_change_token_expires', type: 'timestamp', nullable: true, select: false })
    passwordChangeTokenExpires?: Date | null;

    // --- Privacy ---
    @Column({ name: 'allow_profile_visibility', default: true })
    allowProfileVisibility: boolean;

    @Column({ name: 'allow_email_notifications', default: true })
    allowEmailNotifications: boolean;

    @Column({ name: 'allow_marketing_emails', default: false })
    allowMarketingEmails: boolean;

    // --- Organizational ---
    // --- Organizational ---
    // @ManyToOne(() => OrganizationalUnit)
    // @JoinColumn({ name: 'organizational_unit_id' })
    // organizationalUnit: OrganizationalUnit | null;

    @ManyToOne(() => OrganizationalUnit)
    @JoinColumn({ name: 'organizational_unit_id' })
    organizationalUnit: OrganizationalUnit | null;

    @Column({ name: 'organizational_unit_id', nullable: true, insert: false, update: false })
    organizationalUnitId: string | null;

    @Column({ name: 'employee_code', nullable: true })
    employeeCode?: string;

    // TODO: Deprecate jobTitle in favor of position
    @Column({ name: 'job_title', nullable: true })
    jobTitle?: string;

    @ManyToOne('Position', { nullable: true }) // Using string to avoid circular import if needed, or import directly
    @JoinColumn({ name: 'position_id' })
    position?: any; // Type 'Position'

    @Column({ name: 'position_id', nullable: true })
    positionId?: string;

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

    // --- Dependents ---
    @OneToMany(() => UserDependent, (dependent) => dependent.user, { cascade: true, eager: true, orphanRemoval: true } as any)
    dependents: UserDependent[];

    // --- Bio ---
    @Column({ nullable: true, length: 2000 })
    bio?: string;

    @Column({ nullable: true })
    headline?: string;

    // --- Timestamps ---
    // --- Timestamps ---
    // Inherited from BaseEntity
}
