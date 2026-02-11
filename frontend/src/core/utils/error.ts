import type { TFunction } from 'i18next';

export const extractErrorMessage = (error: any, t?: TFunction, customMappings?: Record<string, string>): string => {
    if (!error?.response?.data) {
        return error?.message || 'An unknown error occurred';
    }

    const { message, details } = error.response.data;
    let mainMessage = message;

    // Tenta usar mappings customizados primeiro
    if (customMappings && customMappings[message]) {
        mainMessage = customMappings[message];
    } else if (t) {
        // Tenta traduzir a mensagem principal (ex: portal:errors.pageNotFound)
        const translated = t(message);
        if (translated !== message) {
            mainMessage = translated;
        } else {
            // Fallback para erros genéricos comuns se a tradução direta falhar
            if (message === 'Validation failed') {
                mainMessage = t('common:errors.validationFailed', 'Falha na validação');
            } else if (message === 'Unauthorized') {
                mainMessage = t('common:errors.unauthorized', 'Não autorizado');
            } else if (message === 'Forbidden') {
                mainMessage = t('common:errors.forbidden', 'Acesso negado');
            } else if (message === 'Bad Request') {
                mainMessage = t('common:errors.badRequest', 'Requisição inválida');
            }
        }
    }

    // Se houver detalhes, anexa à mensagem principal
    if (details) {
        if (Array.isArray(details) && details.length > 0) {
            // Tenta traduzir cada detalhe se houver customMappings
            const translatedDetails = details.map((d: string) => {
                if (customMappings && customMappings[d]) {
                    return customMappings[d];
                }
                return d;
            });
            return `${mainMessage}: ${translatedDetails.join(', ')}`;
        } else if (typeof details === 'string') {
            const detailMsg = (customMappings && customMappings[details]) ? customMappings[details] : details;
            return `${mainMessage}: ${detailMsg}`;
        }
    }

    return mainMessage || 'An error occurred';
};
