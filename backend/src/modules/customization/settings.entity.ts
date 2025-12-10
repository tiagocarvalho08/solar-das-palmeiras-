import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { MenuItem } from './menu-item.entity';

@Entity()
export class Settings {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ default: 'Platform' })
    title: string;

    @Column({ default: '#2563eb' })
    primaryColor: string;

    @Column({ default: '#ffffff', nullable: true })
    inputBackgroundColor: string;

    @Column({ nullable: true })
    logoUrl: string;

    @OneToMany(() => MenuItem, (menuItem) => menuItem.settings, { cascade: true, eager: true, orphanedRowAction: 'delete' })
    menuItems: MenuItem[];
}
