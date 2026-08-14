import { Entity, Column, ManyToOne, JoinColumn } from "typeorm";
import { BaseEntity } from "../../../shared/base.entity";
import { Process } from "./process.entity";

@Entity("ai_agents_steps")
export class Step extends BaseEntity {
    @Column({ type: "uuid", name: "process_id" })
    processId: string;

    @ManyToOne(() => Process, (process) => process.steps, { onDelete: "CASCADE" })
    @JoinColumn({ name: "process_id" })
    process: Process;

    @Column({ type: "varchar", length: 255 })
    name: string;

    @Column({ type: "text", nullable: true })
    description: string;

    @Column({ type: "text" })
    prompt: string;

    @Column({ type: "integer", default: 0 })
    order: number;
}
