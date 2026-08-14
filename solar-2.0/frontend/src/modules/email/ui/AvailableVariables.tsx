
import { Info, Copy } from 'lucide-react';
import { useToast } from '../../../core/ui/toast/useToast';

export const AvailableVariables = () => {
    const { success } = useToast();

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        success(`Copiado: ${text}`);
    };

    const variables = [
        { key: '{{token_unsubscribe}}', desc: 'Token para link de descadastro' },
        { key: '{{unsubscribe_url}}', desc: 'URL completa de descadastro' },
        { key: '{{name}}', desc: 'Nome do destinatário (se disponível)' },
        { key: '{{email}}', desc: 'E-mail do destinatário' },
    ];

    return (
        <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-lg">
            <div className="flex items-center gap-2 mb-2 text-sm font-medium text-blue-800 dark:text-blue-300">
                <Info className="w-4 h-4" />
                Variáveis Disponíveis
            </div>
            <div className="flex flex-wrap gap-2">
                {variables.map((v) => (
                    <button
                        key={v.key}
                        type="button"
                        onClick={() => copyToClipboard(v.key)}
                        title={v.desc}
                        className="group flex items-center gap-1.5 px-2 py-1 bg-white dark:bg-gray-800 border border-blue-200 dark:border-blue-800 rounded text-xs font-mono hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
                    >
                        <span className="text-gray-700 dark:text-gray-300">{v.key}</span>
                        <Copy className="w-3 h-3 text-gray-400 group-hover:text-blue-500" />
                    </button>
                ))}
            </div>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-2">
                Clique para copiar. Estas variáveis serão substituídas automaticamente no envio.
            </p>
        </div>
    );
};
