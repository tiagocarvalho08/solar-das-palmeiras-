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

    @Column({ default: '#10b981', nullable: true }) // emerald-500
    tertiaryColor: string;

    @Column({ default: '#ffffff', nullable: true })
    secondaryColor: string; // Used for Card, Modal, Table, Tabs backgrounds

    @Column({ default: 'Inter' })
    titleFontFamily: string;

    @Column({ default: '1.5rem' })
    titleFontSize: string;

    @Column({ default: 'Inter' })
    subtitleFontFamily: string;

    @Column({ default: '1rem' })
    subtitleFontSize: string;

    @Column({ default: 'Inter' })
    generalFontFamily: string;

    @Column({ default: '1rem' })
    generalFontSize: string;

    @Column({ default: '#111827' }) // gray-900
    mainTextColor: string;

    @Column({ default: '#6b7280', nullable: true }) // gray-500
    secondaryTextColor: string;

    @Column({ default: '#1f2937', nullable: true }) // gray-800 - Platform background
    backgroundColor: string;

    @Column({ default: '#ffffff', nullable: true }) // white - Section header text
    sectionTextColor: string;

    @Column({ default: '#2563eb', nullable: true }) // blue-600 - Section header background
    sectionHeaderColor: string;

    @Column({ nullable: true })
    logoUrl: string;

    @Column({ type: 'simple-array', nullable: true })
    allowedApiTestEnvironments: string[];

    @OneToMany(() => MenuItem, (menuItem) => menuItem.settings, { cascade: true, eager: true, orphanedRowAction: 'delete' })
    menuItems: MenuItem[];
}
