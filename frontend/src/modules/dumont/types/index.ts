export interface Workflow {
    id: string;
    title: string;
    user_id: string;
    status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'CANCELLED';
    current_step_id: string | null;
    context: any;
    messages: ChatMessage[];
    step_executions: StepExecution[];
    account_id: string | null;
    created_at: string;
}

export interface ChatMessage {
    id: string;
    workflow_id: string;
    sender: 'user' | 'bot';
    content: string;
    metadata?: any;
    created_at: string;
}

export interface Step {
    id: string;
    title: string;
    start_message?: string;
    end_message?: string;
    manual_md?: string;
    is_generic: boolean;
}

export interface StepExecution {
    id: string;
    step_id: string;
    status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'SUSPENDED';
    input_data: any;
    output_data: any;
    started_at?: string;
    finished_at?: string;
    step: Step;
}

// --- Novos tipos para Contas e Extrato ---

export interface DumontAccount {
    id: string;
    name: string;
    organizational_unit_id: string;
    organizational_unit?: {
        id: string;
        name: string;
        code: string;
        acronym: string;
    };
    start_date: string;
    weekly_credits_limit: number;
    end_date: string | null;
    created_at: string;
    updated_at: string;
}

export type StatementEntryStatus = 'DELIVERED' | 'NOT_DELIVERED';

export interface DumontStatementEntry {
    id: string;
    account_id: string;
    functionality_name: string;
    status: string;
    credits_consumed: number;
    detailed_text: string;
    delivery_summary: string | null;
    credits_justification: string | null;
    observations: string | null;
    created_by_user_id: string;
    created_at: string;
    updated_at: string;
}
