import { Entity, Column, ManyToOne, JoinColumn } from "typeorm";
import { BaseEntity } from "../../../shared/base.entity";
import { Process } from "./process.entity";
import { Step } from "./step.entity";

@Entity("ai_agents_process_executions")
export class ProcessExecution extends BaseEntity {
    @Column({ type: "uuid", name: "process_id" })
    processId: string;

    @ManyToOne(() => Process, { onDelete: "CASCADE" })
    @JoinColumn({ name: "process_id" })
    process: Process;

    @Column({ type: "uuid", name: "current_step_id", nullable: true })
    currentStepId: string;

    @ManyToOne(() => Step, { onDelete: "SET NULL", nullable: true })
    @JoinColumn({ name: "current_step_id" })
    currentStep: Step;

    @Column({ type: "varchar", length: 50, default: "running" })
    status: string; // running, completed, failed, paused_for_approval
}
