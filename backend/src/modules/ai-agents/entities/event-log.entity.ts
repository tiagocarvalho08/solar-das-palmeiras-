import { Entity, Column, ManyToOne, JoinColumn } from "typeorm";
import { BaseEntity } from "../../../shared/base.entity";
import { ProcessExecution } from "./process-execution.entity";
import { StepExecution } from "./step-execution.entity";

@Entity("ai_agents_event_logs")
export class EventLog extends BaseEntity {
    @Column({ type: "varchar", length: 50, name: "event_id" })
    eventId: string; // Formato EV-XXXX

    @Column({ type: "varchar", length: 100 })
    agent: string; // Ex: Email, Drive, Web, HubSpot, ERP

    @Column({ type: "text", name: "event_description" })
    eventDescription: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    client: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    origin: string;

    @Column({ type: "varchar", length: 50 })
    status: string; // Aguardando, Erro, Executado

    @Column({ type: "varchar", length: 100, name: "human_action", nullable: true })
    humanAction: string;

    @Column({ type: "uuid", name: "process_execution_id", nullable: true })
    processExecutionId: string;

    @ManyToOne(() => ProcessExecution, { onDelete: "SET NULL", nullable: true })
    @JoinColumn({ name: "process_execution_id" })
    processExecution: ProcessExecution;

    @Column({ type: "uuid", name: "step_execution_id", nullable: true })
    stepExecutionId: string;

    @ManyToOne(() => StepExecution, { onDelete: "SET NULL", nullable: true })
    @JoinColumn({ name: "step_execution_id" })
    stepExecution: StepExecution;
}
