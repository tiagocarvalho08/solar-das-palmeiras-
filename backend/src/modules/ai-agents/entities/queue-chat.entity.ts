import { Entity, Column, ManyToOne, JoinColumn } from "typeorm";
import { BaseEntity } from "../../../shared/base.entity";
import { ApprovalQueue } from "./approval-queue.entity";

@Entity("ai_agents_queue_chats")
export class QueueChat extends BaseEntity {
    @Column({ type: "uuid", name: "approval_queue_id" })
    approvalQueueId: string;

    @ManyToOne(() => ApprovalQueue, (queue) => queue.chats, { onDelete: "CASCADE" })
    @JoinColumn({ name: "approval_queue_id" })
    approvalQueue: ApprovalQueue;

    @Column({ type: "varchar", length: 50 })
    sender: string; // user, ai

    @Column({ type: "text" })
    message: string;
}
