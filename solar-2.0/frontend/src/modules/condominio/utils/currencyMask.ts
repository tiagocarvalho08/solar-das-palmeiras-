/**
 * Converte valor numérico em String formatada em Moeda Brasileira R$ 1.234,56
 */
export const formatBRL = (value: number | undefined | null): string => {
    if (value === undefined || value === null || isNaN(value)) return 'R$ 0,00';
    return value.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};

/**
 * Converte string digitada pelo usuário com máscara R$ 1.250,50 para valor numérico float (ex: 1250.50)
 */
export const parseBRLInputValue = (inputVal: string): number => {
    if (!inputVal) return 0;
    // Remove tudo que não for dígito
    const cleanNumbers = inputVal.replace(/\D/g, '');
    if (!cleanNumbers) return 0;
    
    const floatVal = parseFloat(cleanNumbers) / 100;
    return isNaN(floatVal) ? 0 : floatVal;
};

/**
 * Formata um valor numérico direto para string de input formatada com máscara "R$ 1.250,50"
 */
export const formatBRLInputDisplay = (val: number): string => {
    if (!val && val !== 0) return 'R$ 0,00';
    return val.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};
