import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { SquadMember } from './squad-member.entity';

@Entity('kanban_squads')
export class Squad extends BaseEntity {
    @Column()
    name: string;

    @Column({ type: 'text', nullable: true })
    objective?: string;

    @OneToMany(() => SquadMember, (member) => member.squad, { cascade: true })
    members: SquadMember[];
}
