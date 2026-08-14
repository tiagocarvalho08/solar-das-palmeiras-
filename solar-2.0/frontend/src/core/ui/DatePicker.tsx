import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { DayPicker } from 'react-day-picker';
import { format, isValid, parse, parseISO } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import 'react-day-picker/style.css';
import { ptBR, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { Input } from './Input';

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
    placeholder,
    disabled,
    minDate
}) => {
    const { i18n } = useTranslation();
    const currentLocale = i18n.language.startsWith('pt') ? ptBR : enUS;
    const dateFormat = currentLocale === ptBR ? 'dd/MM/yyyy' : 'MM/dd/yyyy';

    const [isOpen, setIsOpen] = useState(false);
    const [inputValue, setInputValue] = useState('');
    const [dropdownStyle, setDropdownStyle] = useState({ top: 0, left: 0 });

    // Parse value to Date object for DayPicker
    const selectedDate = React.useMemo(() => {
        if (!value) return undefined;
        const date = typeof value === 'string' ? parseISO(value) : value;
        return isValid(date) ? date : undefined;
    }, [value]);

    // Update input value when external value changes
    useEffect(() => {
        if (selectedDate && isValid(selectedDate)) {
            setInputValue(format(selectedDate, dateFormat));
        } else {
            setInputValue('');
        }
    }, [selectedDate, dateFormat]);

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
                // Reset input to match selected date on close if invalid
                if (selectedDate && isValid(selectedDate)) {
                    setInputValue(format(selectedDate, dateFormat));
                } else if (!selectedDate) {
                    setInputValue('');
                }
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [selectedDate, dateFormat]);

    const handleDaySelect = (date: Date | undefined) => {
        if (date && onChange) {
            onChange(format(date, 'yyyy-MM-dd'));
            setInputValue(format(date, dateFormat));
            setIsOpen(false);
        } else if (!date && onChange) {
            onChange('');
            setInputValue('');
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let val = e.target.value.replace(/\D/g, '');
        if (val.length > 8) val = val.slice(0, 8);
        if (val.length > 4) {
            val = val.slice(0, 2) + '/' + val.slice(2, 4) + '/' + val.slice(4);
        } else if (val.length > 2) {
            val = val.slice(0, 2) + '/' + val.slice(2);
        }
        setInputValue(val);

        // Try to parse manually entered date
        if (val.length === 10) { // Simple length check before parsing
            const parsedDate = parse(val, dateFormat, new Date());
            if (isValid(parsedDate)) {
                if (onChange) {
                    onChange(format(parsedDate, 'yyyy-MM-dd'));
                }
            }
        } else if (val === '') {
            if (onChange) onChange('');
        }
    };

    const handleInputClick = () => {
        if (!disabled && !isOpen && wrapperRef.current) {
            const rect = wrapperRef.current.getBoundingClientRect();
            setDropdownStyle({
                top: rect.bottom + 5,
                left: rect.left,
            });
            setIsOpen(true);
        }
    };

    // Calculate year range
    const currentYear = new Date().getFullYear();
    const fromYear = 1900;
    const toYear = currentYear + 10;

    return (
        <div className={twMerge("w-full relative", className)} ref={wrapperRef}>
            <Input
                label={label}
                error={error}
                placeholder={placeholder || dateFormat.toLowerCase()}
                value={inputValue}
                onChange={handleInputChange}
                onClick={handleInputClick}
                disabled={disabled}
                rightIcon={
                    <CalendarIcon
                        className="w-4 h-4 cursor-pointer hover:text-primary-600"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleInputClick();
                        }}
                    />
                }
                autoComplete="off"
            />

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
                        onSelect={handleDaySelect}
                        locale={currentLocale}
                        captionLayout="dropdown"
                        fromYear={fromYear}
                        toYear={toYear}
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
    );
};
