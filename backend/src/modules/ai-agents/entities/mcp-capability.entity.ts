import { Entity, Column } from "typeorm";
import { BaseEntity } from "../../../shared/base.entity";

@Entity("ai_agents_mcp_capabilities")
export class McpCapability extends BaseEntity {
    @Column({ type: "varchar", length: 100, unique: true })
    name: string;

    @Column({ type: "text" })
    description: string;

    @Column({ type: "boolean", default: true })
    active: boolean;
}
