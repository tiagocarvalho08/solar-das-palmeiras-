import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Loader2, Check } from 'lucide-react';
import { Input } from './Input';
import { twMerge } from 'tailwind-merge';

interface AsyncSelectProps<T> {
    label?: string;
    placeholder?: string;
    value?: T | null;
    onChange: (value: T | null) => void;
    loadOptions: (query: string) => Promise<T[]>;
    getOptionLabel: (option: T) => string;
    getOptionValue: (option: T) => string;
    renderOption?: (option: T, isSelected: boolean) => React.ReactNode;
    disabled?: boolean;
    className?: string;
}

export function AsyncSelect<T>({
    label,
    placeholder = 'Buscar...',
    value,
    onChange,
    loadOptions,
    getOptionLabel,
    getOptionValue,
    renderOption,
    disabled = false,
    className
}: AsyncSelectProps<T>) {
    const [query, setQuery] = useState('');
    const [options, setOptions] = useState<T[]>([]);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Debounce Search
    useEffect(() => {
        const timer = setTimeout(() => {
            if (isOpen) { // Only search if open or query changed explicitly
                fetchOptions(query);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [query]);

    // Initial fetch when opening
    useEffect(() => {
        if (isOpen && options.length === 0 && !loading) {
            fetchOptions('');
        }
    }, [isOpen]);

    const fetchOptions = async (q: string) => {
        setLoading(true);
        try {
            const results = await loadOptions(q);
            setOptions(results);
        } catch (error) {
            console.error('AsyncSelect load error:', error);
            setOptions([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSelect = (option: T) => {
        onChange(option);
        setIsOpen(false);
        setQuery('');
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange(null);
        setQuery('');
    };

    // If value is selected, show it specially or just text? 
    // Implementing a "selected view" vs "search view"

    return (
        <div className={twMerge("relative space-y-1", className)} ref={containerRef}>
            {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}

            <div className="relative">
                {!!value ? (
                    <div
                        className={twMerge(
                            "flex items-center justify-between w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm",
                            disabled ? "bg-gray-100 opacity-50 cursor-not-allowed" : "cursor-pointer hover:bg-gray-50",
                            className
                        )}
                        onClick={() => !disabled && setIsOpen(!isOpen)}
                    >
                        <span className="truncate">{getOptionLabel(value)}</span>
                        <div className="flex items-center gap-2">
                            {!disabled && (
                                <button
                                    onClick={handleClear}
                                    className="text-gray-400 hover:text-gray-600 focus:outline-none"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                        <Input
                            placeholder={placeholder}
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setIsOpen(true);
                            }}
                            onFocus={() => setIsOpen(true)}
                            disabled={disabled}
                            className="pl-10"
                        />
                        {loading && (
                            <div className="absolute right-3 top-2.5">
                                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                            </div>
                        )}
                    </div>
                )}

                {/* Dropdown Options */}
                {isOpen && !disabled && (
                    <div className="absolute z-50 w-full mt-1 bg-white rounded-md border border-gray-200 shadow-lg max-h-60 overflow-auto">
                        {!loading && options.length === 0 && (
                            <div className="p-4 text-center text-sm text-gray-500">
                                Nenhuma opção encontrada
                            </div>
                        )}

                        {options.map((option) => {
                            // Compare using value getter
                            const isOptSelected = value && getOptionValue(option) === getOptionValue(value);
                            return (
                                <button
                                    key={getOptionValue(option)}
                                    onClick={() => handleSelect(option)}
                                    className={twMerge(
                                        "w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center justify-between transition-colors",
                                        isOptSelected && "bg-indigo-50 text-indigo-700"
                                    )}
                                >
                                    <div className="flex-1">
                                        {renderOption ? renderOption(option, !!isOptSelected) : getOptionLabel(option)}
                                    </div>
                                    {isOptSelected && <Check size={16} className="text-indigo-600" />}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
