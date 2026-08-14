import { Entity, Column, ManyToOne, JoinColumn } from "typeorm";
import { BaseEntity } from "../../../shared/base.entity";
import { ProcessExecution } from "./process-execution.entity";
import { Step } from "./step.entity";

@Entity("ai_agents_step_executions")
export class StepExecution extends BaseEntity {
    @Column({ type: "uuid", name: "process_execution_id" })
    processExecutionId: string;

    @ManyToOne(() => ProcessExecution, { onDelete: "CASCADE" })
    @JoinColumn({ name: "process_execution_id" })
    processExecution: ProcessExecution;

    @Column({ type: "uuid", name: "step_id" })
    stepId: string;

    @ManyToOne(() => Step, { onDelete: "CASCADE" })
    @JoinColumn({ name: "step_id" })
    step: Step;

    @Column({ type: "varchar", length: 50, default: "running" })
    status: string; // running, completed, failed, waiting_approval

    @Column({ type: "text", name: "prompt_input" })
    promptInput: string;

    @Column({ type: "text", name: "response_output", nullable: true })
    responseOutput: string;
}
