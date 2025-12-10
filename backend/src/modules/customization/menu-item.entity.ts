import { Entity, Column, PrimaryGeneratedColumn, ManyToOne } from 'typeorm';
import { Settings } from './settings.entity';

@Entity()
export class MenuItem {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    label: string;

    @Column()
    path: string;

    @Column()
    icon: string;

    @Column({ default: 0 })
    order: number;

    @ManyToOne(() => Settings, (settings) => settings.menuItems, { onDelete: 'CASCADE' })
    settings: Settings;
}
