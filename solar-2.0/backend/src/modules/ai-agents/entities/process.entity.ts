import { Entity, Column, OneToMany } from "typeorm";
import { BaseEntity } from "../../../shared/base.entity";
import { Step } from "./step.entity";

@Entity("ai_agents_processes")
export class Process extends BaseEntity {
    @Column({ type: "varchar", length: 255 })
    name: string;

    @Column({ type: "text", nullable: true })
    description: string;

    @Column({ type: "timestamp", name: "start_date" })
    startDate: Date;

    @Column({ type: "timestamp", name: "end_date", nullable: true })
    endDate: Date | null;

    @Column({ type: "varchar", length: 50, default: "Ativo" })
    status: string; // Ativo, Pausado

    @OneToMany(() => Step, (step) => step.process, { cascade: true })
    steps: Step[];
}
