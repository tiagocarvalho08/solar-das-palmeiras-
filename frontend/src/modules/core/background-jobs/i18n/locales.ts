export const backgroundJobsPt = {
    title: "Filas de Processamento (Jobs)",
    description: "Acompanhe e reenvie processos que rodam de forma assíncrona no servidor.",
    table: {
        title: "Histórico de Execuções",
        type: "Tipo (Comando)",
        status: "Status",
        attempts: "Tentativas",
        createdAt: "Criado em",
        error: "Erro Capturado"
    },
    actions: {
        retry: "Reenviar Job",
        retryTitle: "Confirmação de Reenvio",
        retryConfirm: "Tem certeza que deseja colocar este job novamente na fila de processamento? O sistema fará uma nova tentativa."
    },
    messages: {
        retrySuccess: "Job enfileirado com sucesso!"
    }
};

export const backgroundJobsEn = {
    title: "Background Jobs",
    description: "Monitor and retry asynchronous server processes.",
    table: {
        title: "Execution History",
        type: "Type (Command)",
        status: "Status",
        attempts: "Attempts",
        createdAt: "Created At",
        error: "Captured Error"
    },
    actions: {
        retry: "Retry Job",
        retryTitle: "Retry Confirmation",
        retryConfirm: "Are you sure you want to enqueue this job again? The system will make a new attempt."
    },
    messages: {
        retrySuccess: "Job successfully enqueued!"
    }
};
