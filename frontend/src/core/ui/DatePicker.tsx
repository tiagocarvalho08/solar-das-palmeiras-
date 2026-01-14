import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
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
    minDate?: Date;
}

export const DatePicker: React.FC<DatePickerProps> = ({
    value,
    onChange,
    label,
    error,
    className,
    placeholder = 'Select date...',
    disabled,
    minDate
}) => {
    const { i18n } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [dropdownStyle, setDropdownStyle] = useState({ top: 0, left: 0, minWidth: 0 });

    // Parse value to Date object for DayPicker
    const selectedDate = typeof value === 'string' && value
        ? parseISO(value)
        : value instanceof Date
            ? value
            : undefined;

    const wrapperRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Click outside to close
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target as Node) &&
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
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
                    onClick={() => {
                        if (!disabled) {
                            if (!isOpen && wrapperRef.current) {
                                const rect = wrapperRef.current.getBoundingClientRect();
                                setDropdownStyle({
                                    top: rect.bottom + 5,
                                    left: rect.left,
                                    minWidth: rect.width
                                });
                            }
                            setIsOpen(!isOpen);
                        }
                    }}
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

                {isOpen && createPortal(
                    <div
                        ref={dropdownRef}
                        className="fixed z-[9999] p-2 bg-white rounded-lg shadow-xl border border-gray-200 animate-in fade-in zoom-in-95 duration-200"
                        style={{
                            top: dropdownStyle.top,
                            left: dropdownStyle.left,
                        }}
                    >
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
                            disabled={minDate ? { before: minDate } : undefined}
                            fromDate={minDate}
                        />
                    </div>,
                    document.body
                )}
            </div>
            {error && (
                <p className="mt-1 text-xs text-red-500">{error}</p>
            )}
        </div>
    );
};
