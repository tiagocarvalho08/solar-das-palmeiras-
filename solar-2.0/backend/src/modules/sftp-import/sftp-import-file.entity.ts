import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum SftpFileStatus {
    PENDING = 'PENDING',
    PROCESSING = 'PROCESSING',
    SUCCESS = 'SUCCESS',
    ERROR = 'ERROR'
}

@Entity('sftpImport_files')
export class SftpImportFile {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 255 })
    filename: string;

    @Column({ type: 'enum', enum: SftpFileStatus, default: SftpFileStatus.PENDING })
    status: SftpFileStatus;

    @Column({ type: 'text', nullable: true })
    error_message: string;

    @Column({ type: 'timestamp', nullable: true })
    processed_at: Date;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;
}
