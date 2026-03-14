import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, OneToOne, JoinColumn } from 'typeorm';
import { DriveFileVersion } from './drive-file-version.entity';

export enum AccessType {
    PUBLIC = 'public',
    RESTRICTED = 'restricted',
}

@Entity('drive_files')
export class DriveFile {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    name: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({
        type: 'enum',
        enum: AccessType,
        default: AccessType.RESTRICTED,
    })
    access_type: AccessType;

    @Column({ nullable: true })
    origin_module: string;

    @Column({ default: 1 })
    current_version: number;

    @Column({ type: 'jsonb', nullable: true })
    metadata: any;

    @Column({ default: true })
    active: boolean;

    @Column({ nullable: true })
    last_accessed_at: Date;

    @Column({ default: false })
    is_purged: boolean;

    @Column({ type: 'timestamp', nullable: true })
    deleted_at: Date | null;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;

    @OneToMany('DriveFileVersion', 'file')
    versions: DriveFileVersion[];

    @Column({ nullable: true })
    last_version_id: string;

    @OneToOne(() => DriveFileVersion)
    @JoinColumn({ name: 'last_version_id' })
    lastVersion: DriveFileVersion;
}
