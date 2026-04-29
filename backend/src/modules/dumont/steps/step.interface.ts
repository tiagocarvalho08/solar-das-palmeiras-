export interface StepResult {
    success: boolean;
    nextStepId?: string;
    message?: string;
    outputData?: any;
    waitReason?: 'USER_INPUT' | 'ADMIN_INTERVENTION';
}

export interface IDumontStep {
    execute(workflowId: string, inputData: any): Promise<StepResult>;
}
