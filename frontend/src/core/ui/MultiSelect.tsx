import React, { useState, useRef, useEffect } from 'react';
import { X, Check, ChevronDown, Search } from 'lucide-react';
import { Badge } from './Badge';
import { twMerge } from 'tailwind-merge';

interface MultiSelectProps {
    label?: string;
    options: { label: string; value: string }[];
    value: string[];
    onChange: (value: string[]) => void;
    placeholder?: string;
    description?: string;
    className?: string;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
    label,
    options,
    value,
    onChange,
    placeholder = 'Selecionar opções...',
    description,
    className
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const toggleOption = (optValue: string) => {
        if (value.includes(optValue)) {
            onChange(value.filter(v => v !== optValue));
        } else {
            onChange([...value, optValue]);
        }
    };

    const removeOption = (e: React.MouseEvent, optValue: string) => {
        e.stopPropagation();
        onChange(value.filter(v => v !== optValue));
    };

    const filteredOptions = options.filter(opt =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className={twMerge("w-full space-y-1", className)} ref={containerRef}>
            {label && (
                <label className="block text-sm font-bold text-gray-700">
                    {label}
                </label>
            )}

            <div
                className={twMerge(
                    "min-h-[42px] p-1.5 border border-gray-300 rounded-lg bg-white flex flex-wrap gap-1.5 cursor-pointer relative transition-all",
                    isOpen ? "ring-2 ring-[var(--primary-color)]/20 border-[var(--primary-color)] shadow-sm" : "hover:border-gray-400 shadow-sm"
                )}
                onClick={() => setIsOpen(!isOpen)}
            >
                {value.length > 0 ? (
                    value.map(val => {
                        const opt = options.find(o => o.value === val);
                        return (
                            <Badge
                                key={val}
                                variant="info"
                                className="pl-2 pr-1 h-6 flex items-center gap-1 animate-in zoom-in-95 duration-200"
                            >
                                {opt ? opt.label : val}
                                <X
                                    size={12}
                                    className="cursor-pointer hover:bg-white/20 rounded-full"
                                    onClick={(e) => removeOption(e, val)}
                                />
                            </Badge>
                        );
                    })
                ) : (
                    <span className="text-gray-400 text-sm px-2 py-1">{placeholder}</span>
                )}

                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                    <ChevronDown size={18} className={twMerge("transition-transform duration-200", isOpen && "rotate-180")} />
                </div>
            </div>

            {isOpen && (
                <div className="relative z-[100]">
                    <div className="absolute top-1 w-full bg-white border border-gray-200 rounded-lg shadow-xl animate-in slide-in-from-top-2 duration-200 overflow-hidden">
                        <div className="p-2 border-b border-gray-50 flex items-center gap-2 bg-gray-50/50">
                            <Search size={14} className="text-gray-400" />
                            <input
                                autoFocus
                                className="bg-transparent border-none outline-none text-xs w-full h-6"
                                placeholder="Filtrar..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                        <div className="max-h-60 overflow-y-auto p-1">
                            {filteredOptions.length > 0 ? (
                                filteredOptions.map(opt => {
                                    const isSelected = value.includes(opt.value);
                                    return (
                                        <div
                                            key={opt.value}
                                            className={twMerge(
                                                "flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors cursor-pointer",
                                                isSelected ? "bg-[var(--primary-color)]/5 text-[var(--primary-color)] font-medium" : "hover:bg-gray-100 text-gray-700"
                                            )}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleOption(opt.value);
                                            }}
                                        >
                                            {opt.label}
                                            {isSelected && <Check size={16} className="text-[var(--primary-color)]" />}
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="p-4 text-center text-xs text-gray-400">
                                    Nenhuma opção encontrada
                                </div>
                            )}
                        </div>
                        {value.length > 0 && (
                            <div className="p-2 border-top border-gray-50 bg-gray-50 flex justify-end">
                                <button
                                    className="text-[10px] uppercase font-bold text-gray-400 hover:text-[var(--primary-color)] transition-colors"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onChange([]);
                                    }}
                                >
                                    Limpar Tudo
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {description && (
                <p className="text-xs text-gray-400 mt-1">{description}</p>
            )}
        </div>
    );
};
