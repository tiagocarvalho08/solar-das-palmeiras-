import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { DriveFile } from './drive-file.entity';

@Entity('drive_file_versions')
export class DriveFileVersion {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    file_id: string;

    @ManyToOne(() => DriveFile, (file) => file.versions)
    @JoinColumn({ name: 'file_id' })
    file: DriveFile;

    @Column()
    version_number: number;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column()
    storage_path: string;

    @Column()
    mime_type: string;

    @Column({ type: 'bigint' })
    size: number;

    @Column({ nullable: true })
    adding_module: string;

    @CreateDateColumn()
    created_at: Date;
}
