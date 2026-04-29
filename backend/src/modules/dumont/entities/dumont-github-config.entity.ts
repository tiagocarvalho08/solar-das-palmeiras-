import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('dumont_github_config')
export class DumontGithubConfig {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 255 })
    url: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 100 })
    base_branch: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 100 })
    username: string;

    @ApiProperty()
    @Column({ type: 'text' })
    token: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 255 })
    author_name: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 255 })
    author_email: string;

    @CreateDateColumn({ type: 'timestamptz' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updated_at: Date;
}
