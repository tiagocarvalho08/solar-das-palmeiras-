export const KanbanI18n = {
    'pt-BR': {
        automation: {
            analyzing: 'Ok. Estou analisando o card e em breve coloco minha análise aqui.',
            acceptanceCriteriaTitle: '### Critérios de Aceite (Gerado por IA)',
            creatingNewCards: 'Estou analisando e criando os cards filhos. Aguarde...',
            newCardsCreated: 'Foram criados {{count}} cards filhos a partir desta análise.',
            newCardsFailed: 'Falha ao processar o retorno da IA. O formato do JSON era inválido.',
            newCardsValidationError: 'Um ou mais cards possuem dados inválidos e a operação foi abortada.',
            laneNotFound: 'Raia "{{lane}}" não encontrada na sprint atual.',
            maxCardsExceeded: 'O limite máximo de {{max}} cards foi atingido. Apenas os primeiros {{max}} foram criados.',
        },
        system: {
            statusChanged: '{{user}} alterou o status de {{old}} para {{new}}',
            cardMoved: '{{user}} moveu o card de {{old}} para {{new}}',
        }
    },
    'en-US': {
        automation: {
            analyzing: 'Ok. I am analyzing the card and will post my analysis shortly.',
            acceptanceCriteriaTitle: '### Acceptance Criteria (AI Generated)',
            creatingNewCards: 'I am analyzing and creating child cards. Please wait...',
            newCardsCreated: '{{count}} child cards were created from this analysis.',
            newCardsFailed: 'Failed to process AI response. The JSON format was invalid.',
            newCardsValidationError: 'One or more cards have invalid data and the operation was aborted.',
            laneNotFound: 'Lane "{{lane}}" not found in the current sprint.',
            maxCardsExceeded: 'The maximum limit of {{max}} cards was reached. Only the first {{max}} were created.',
        },
        system: {
            statusChanged: '{{user}} changed status from {{old}} to {{new}}',
            cardMoved: '{{user}} moved card from {{old}} to {{new}}',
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
