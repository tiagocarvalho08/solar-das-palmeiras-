import { Entity, Column, OneToMany } from 'typeorm';
import { ModuleRelease } from './module-release.entity';
import { ModuleMenuItem } from './module-menu-item.entity';
import { ModuleDependency } from './module-dependency.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('modules_base_modules')
export class Module extends BaseEntity {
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

    @OneToMany(() => ModuleMenuItem, (menuItem) => menuItem.module, { cascade: true })
    menuItems: ModuleMenuItem[];

    @OneToMany(() => ModuleDependency, (dependency) => dependency.module, { cascade: true })
    moduleDependencies: ModuleDependency[];

    @OneToMany(() => ModuleRelease, (release) => release.module)
    releases: ModuleRelease[];
}
