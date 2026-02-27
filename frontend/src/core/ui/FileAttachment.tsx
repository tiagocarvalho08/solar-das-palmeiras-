import React, { useRef, useState } from 'react';
import { Paperclip, X, FileImage } from 'lucide-react';

interface FileAttachmentProps {
    label: string;
    /** Extensões aceitas no formato '.png,.jpg,.jpeg,.webp' etc. */
    accept?: string;
    /** Preview URL para exibir quando já existe arquivo anexado */
    previewUrl?: string;
    /** Callback quando o arquivo é selecionado */
    onChange: (file: File | null) => void;
    /** Texto de ajuda */
    hint?: string;
    /** Nome do arquivo já anexado */
    currentFileName?: string;
    /** Desabilitar */
    disabled?: boolean;
}

export const FileAttachment: React.FC<FileAttachmentProps> = ({
    label,
    accept = 'image/*',
    previewUrl,
    onChange,
    hint,
    currentFileName,
    disabled = false,
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [localPreview, setLocalPreview] = useState<string | null>(null);
    const [fileName, setFileName] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (file) {
            setFileName(file.name);
            // Preview para imagens
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (ev) => setLocalPreview(ev.target?.result as string);
                reader.readAsDataURL(file);
            }
            onChange(file);
        }
    };

    const handleRemove = () => {
        setLocalPreview(null);
        setFileName(null);
        if (inputRef.current) inputRef.current.value = '';
        onChange(null);
    };

    const displayPreview = localPreview || previewUrl;
    const displayName = fileName || currentFileName;

    return (
        <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-main)' }}>
                {label}
            </label>
            <div
                className="border-2 border-dashed rounded-lg p-4 transition-colors cursor-pointer hover:border-blue-400"
                style={{ borderColor: 'var(--tertiary-color)', backgroundColor: 'var(--secondary-color)' }}
                onClick={() => !disabled && inputRef.current?.click()}
            >
                {displayName || displayPreview ? (
                    <div className="flex items-center gap-3">
                        {displayPreview ? (
                            <img
                                src={displayPreview}
                                alt="preview"
                                className="w-16 h-16 object-contain rounded-lg border"
                                style={{ borderColor: 'var(--tertiary-color)' }}
                            />
                        ) : (
                            <div className="w-16 h-16 flex items-center justify-center rounded-lg border bg-gray-50" style={{ borderColor: 'var(--tertiary-color)' }}>
                                <Paperclip size={24} style={{ color: 'var(--text-secondary)' }} />
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate" style={{ color: 'var(--text-main)' }}>
                                {displayName || 'Imagem'}
                            </p>
                            {hint && (
                                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                    {hint}
                                </p>
                            )}
                        </div>
                        {!disabled && (
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleRemove(); }}
                                className="p-1 rounded-full hover:bg-red-100 text-red-500 transition-colors"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2 py-2">
                        <div className="p-2 rounded-full" style={{ backgroundColor: 'var(--tertiary-color)' }}>
                            {accept?.includes('image') ? (
                                <FileImage size={20} style={{ color: 'var(--text-secondary)' }} />
                            ) : (
                                <Paperclip size={20} style={{ color: 'var(--text-secondary)' }} />
                            )}
                        </div>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                            {hint || 'Clique para selecionar um arquivo'}
                        </p>
                    </div>
                )}
                <input
                    ref={inputRef}
                    type="file"
                    accept={accept}
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={disabled}
                />
            </div>
        </div>
    );
};
