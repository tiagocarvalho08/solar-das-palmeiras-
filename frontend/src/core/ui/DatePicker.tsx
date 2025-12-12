import React, { useState, useRef, useEffect } from 'react';
import { DayPicker } from 'react-day-picker';
import { format, isValid, parseISO } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import 'react-day-picker/style.css';
import { ptBR, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

interface DatePickerProps {
    value?: string | Date; // Date or ISO string
    onChange?: (date: string) => void;
    label?: string;
    error?: string;
    className?: string;
    placeholder?: string;
    disabled?: boolean;
}

export const DatePicker: React.FC<DatePickerProps> = ({
    value,
    onChange,
    label,
    error,
    className,
    placeholder = 'Select date...',
    disabled
}) => {
    const { i18n } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);

    // Parse value to Date object for DayPicker
    const selectedDate = typeof value === 'string' && value
        ? parseISO(value)
        : value instanceof Date
            ? value
            : undefined;

    const wrapperRef = useRef<HTMLDivElement>(null);

    // Click outside to close
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (date: Date | undefined) => {
        if (date && onChange) {
            // Return YYYY-MM-DD string
            onChange(format(date, 'yyyy-MM-dd'));
            setIsOpen(false);
        } else if (!date && onChange) {
            onChange(''); // Clear
        }
    };

    const displayValue = selectedDate && isValid(selectedDate)
        ? format(selectedDate, 'P', { locale: i18n.language.startsWith('pt') ? ptBR : enUS })
        : '';

    return (
        <div className={twMerge("w-full relative", className)} ref={wrapperRef}>
            {label && (
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    {label}
                </label>
            )}
            <div className="relative">
                <button
                    type="button"
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                    disabled={disabled}
                    className={twMerge(
                        "w-full px-3 py-2 text-left border rounded-lg flex items-center justify-between transition-all bg-white",
                        "hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500",
                        error ? "border-red-500 hover:border-red-600" : "border-gray-300",
                        disabled && "bg-gray-100 text-gray-500 cursor-not-allowed",
                        !displayValue && "text-gray-400"
                    )}
                >
                    <span className="truncate">
                        {displayValue || placeholder}
                    </span>
                    <CalendarIcon className="w-4 h-4 text-gray-500 ml-2 flex-shrink-0" />
                </button>

                {isOpen && (
                    <div className="absolute z-50 left-0 mt-2 p-2 bg-white rounded-lg shadow-xl border border-gray-200">
                        <DayPicker
                            mode="single"
                            selected={selectedDate}
                            onSelect={handleSelect}
                            locale={i18n.language.startsWith('pt') ? ptBR : enUS}
                            modifiersClassNames={{
                                selected: 'bg-primary-600 text-white hover:bg-primary-700',
                                today: 'text-primary-600 font-bold'
                            }}
                            styles={{
                                caption: { textTransform: 'capitalize' }
                            }}
                        />
                    </div>
                )}
            </div>
            {error && (
                <p className="mt-1 text-xs text-red-500">{error}</p>
            )}
        </div>
    );
};
