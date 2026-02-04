export const KanbanI18n = {
    'pt-BR': {
        automation: {
            analyzing: 'Ok. Estou analisando o card e em breve coloco minha análise aqui.',
            acceptanceCriteriaTitle: '### Critérios de Aceite (Gerado por IA)',
        }
    },
    'en-US': {
        automation: {
            analyzing: 'Ok. I am analyzing the card and will post my analysis shortly.',
            acceptanceCriteriaTitle: '### Acceptance Criteria (AI Generated)',
        }
    }
};

export type KanbanLocale = keyof typeof KanbanI18n;

export const getKanbanTranslation = (lang: string = 'pt-BR', key: string): string => {
    // Basic nested key retrieval 'automation.analyzing'
    const localeData = KanbanI18n[lang as KanbanLocale] || KanbanI18n['pt-BR'];
    const keys = key.split('.');
    let result: any = localeData;

    for (const k of keys) {
        result = result?.[k];
    }

    return result || key;
};
