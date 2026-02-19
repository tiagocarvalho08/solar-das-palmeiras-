import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleMenuItem } from './module-menu-item.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('modules_menu_item_permissions')
export class ModuleMenuItemPermission extends BaseEntity {
    @Column({ name: 'menu_item_id' })
    menuItemId: string;

    @ManyToOne(() => ModuleMenuItem, (menuItem) => menuItem.permissions, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'menu_item_id' })
    menuItem: ModuleMenuItem;

    @Column()
    method: string;

    @Column({ name: 'permission_key' })
    permissionKey: string;

    @Column({ type: 'text', nullable: true })
    description: string;
}
