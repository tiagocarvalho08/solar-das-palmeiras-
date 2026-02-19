import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Module } from './module.entity';
import { ModuleMenuItemPermission } from './module-menu-item-permission.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('modules_menu_items')
export class ModuleMenuItem extends BaseEntity {
    @Column({ name: 'module_id' })
    moduleId: string;

    @ManyToOne(() => Module, (module) => module.menuItems, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'module_id' })
    module: Module;

    @Column()
    key: string;

    @Column()
    title: string;

    @Column({ nullable: true })
    icon: string;

    @Column()
    route: string;

    @OneToMany(() => ModuleMenuItemPermission, (permission) => permission.menuItem, { cascade: true })
    permissions: ModuleMenuItemPermission[];
}
