import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ModuleRelease } from './module-release.entity';

@Entity('modules')
export class Module {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    key: string;

    @Column()
    name: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'text', nullable: true })
    readme: string;

    @Column({ default: '1.0.0' })
    version: string;

    @Column({ type: 'jsonb', nullable: true })
    menuItems: any;

    @Column({ type: 'jsonb', nullable: true })
    dependencies: string[];

    @OneToMany(() => ModuleRelease, (release) => release.module)
    releases: ModuleRelease[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
