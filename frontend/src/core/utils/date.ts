export function formatDate(date: string | Date, includeTime: boolean = false): string {
    if (!date) return '-';
    const d = typeof date === 'string' ? new Date(date) : date;

    if (isNaN(d.getTime())) return '-';

    const datePart = d.toLocaleDateString('pt-BR');
    if (!includeTime) return datePart;

    const timePart = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${datePart} ${timePart}`;
}
