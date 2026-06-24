import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from "typeorm";
import { BaseEntity } from "../../../shared/base.entity";
import { ProcessExecution } from "./process-execution.entity";
import { StepExecution } from "./step-execution.entity";
import { QueueChat } from "./queue-chat.entity";

@Entity("ai_agents_approval_queue")
export class ApprovalQueue extends BaseEntity {
    @Column({ type: "varchar", length: 50, name: "event_id" })
    eventId: string; // Ex: EV-4887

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

    @Column({ type: "text", name: "proposed_action" })
    proposedAction: string;

    @Column({ type: "integer", default: 0 })
    confidence: number;

    @Column({ type: "varchar", length: 100, name: "agent_name" })
    agentName: string;

    @Column({ type: "varchar", length: 50, default: "pending" })
    status: string; // pending, approved, rejected

    @Column({ type: "varchar", length: 50, name: "action_type", default: "conversar" })
    actionType: string; // conversar, confirmar_rejeitar, ambos

    @Column({ type: "text", name: "suggested_payload", nullable: true })
    suggestedPayload: string; // Serializado como JSON string para evitar tipo JSON/JSONB no banco

    @OneToMany(() => QueueChat, (chat) => chat.approvalQueue, { cascade: true })
    chats: QueueChat[];
}
