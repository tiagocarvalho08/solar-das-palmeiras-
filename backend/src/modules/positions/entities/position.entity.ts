import { Entity, Column, OneToMany, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { PositionItem } from './position-item.entity';
import { OrganizationalUnit } from '../../organizational-unit/organizational-unit.entity';

export enum PositionStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
}

@Entity('positions')
export class Position extends BaseEntity {
    @Column({ unique: true })
    name: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ name: 'job_family', nullable: true })
    jobFamily?: string;

    @Column({ name: 'career_track', nullable: true })
    careerTrack?: string;

    @Column({ nullable: true })
    level?: string;

    @Column({ nullable: true })
    seniority?: string;

    @Column({ type: 'text', nullable: true })
    scope?: string;

    // Grau de autonomia
    @Column({ name: 'autonomy_degree', type: 'text', nullable: true })
    autonomyDegree?: string;

    @Column({ name: 'decision_making_degree', type: 'text', nullable: true })
    decisionMakingDegree?: string;

    @Column({ name: 'progression_criteria', type: 'text', nullable: true })
    progressionCriteria?: string;

    @Column({ name: 'evaluation_criteria', type: 'text', nullable: true })
    evaluationCriteria?: string;

    @Column({ name: 'delivery_expectations', type: 'text', nullable: true })
    deliveryExpectations?: string;

    @Column({ name: 'min_experience', type: 'text', nullable: true })
    minExperience?: string;

    @Column({ name: 'is_promotion_eligible', default: true })
    isPromotionEligible: boolean;

    @Column({ name: 'valid_from', type: 'date' })
    validFrom: string; // TypeORM date column maps to string or Date object. string is safer for YYYY-MM-DD.

    @Column({ name: 'valid_to', type: 'date', nullable: true })
    validTo?: string;

    @Column({
        type: 'enum',
        enum: PositionStatus,
        default: PositionStatus.ACTIVE,
    })
    status: PositionStatus;

    // Relations

    @OneToMany(() => PositionItem, (item) => item.position, { cascade: true, eager: true })
    items: PositionItem[];

    // Relação com cargos anterior e posterior (Self-referencing)
    @Column({ name: 'previous_position_id', nullable: true })
    previousPositionId?: string;

    @ManyToOne(() => Position)
    @JoinColumn({ name: 'previous_position_id' })
    previousPosition?: Position;

    @Column({ name: 'next_position_id', nullable: true })
    nextPositionId?: string;

    @ManyToOne(() => Position)
    @JoinColumn({ name: 'next_position_id' })
    nextPosition?: Position;

    // Unidade Organizacional (opcional, mas comum em cargos) - Removido pois o prompt não pediu explicitamente vínculo com U.O. no Cargo, 
    // pediu apenas "unidade organizacional" na lista de atributos da primeira mensagem, mas na segunda detalhou mais atributos de carreira.
    // O prompt original dizia: "unidade organizacional". Vou adicionar.

    @Column({ name: 'organizational_unit_id', nullable: true })
    organizationalUnitId?: string;

    @ManyToOne(() => OrganizationalUnit)
    @JoinColumn({ name: 'organizational_unit_id' })
    organizationalUnit?: OrganizationalUnit;


    @Column({ name: 'workload_hours_daily', type: 'int', nullable: true }) // Carga horária diária
    workloadHoursDaily?: number;
}
