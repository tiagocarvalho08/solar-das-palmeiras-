import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('menu_group_items')
export class MenuGroupItem {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'group_id', type: 'uuid' })
    groupId: string;

    @Column()
    label: string;

    @Column()
    path: string;

    @Column()
    icon: string;

    @Column({ default: 0 })
    order: number;

    @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
    updatedAt: Date;
}
