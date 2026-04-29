export interface Workflow {
    id: string;
    title: string;
    user_id: string;
    status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'CANCELLED';
    current_step_id: string | null;
    context: any;
    messages: ChatMessage[];
    step_executions: StepExecution[];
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
