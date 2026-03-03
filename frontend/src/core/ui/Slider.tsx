import React, { useState, useEffect } from 'react';

interface SliderProps {
    label?: string;
    min?: number;
    max?: number;
    step?: number;
    value: number;
    onChange: (value: number) => void;
    unit?: string;
    disabled?: boolean;
}

export const Slider: React.FC<SliderProps> = ({
    label,
    min = 0,
    max = 100,
    step = 1,
    value,
    onChange,
    unit = '%',
    disabled = false,
}) => {
    const [inputValue, setInputValue] = useState(value.toString());

    useEffect(() => {
        setInputValue(value.toString());
    }, [value]);

    const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = parseFloat(e.target.value);
        onChange(newValue);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInputValue(e.target.value);
    };

    const handleInputBlur = () => {
        let newValue = parseFloat(inputValue);
        if (isNaN(newValue)) {
            newValue = value;
        } else {
            newValue = Math.max(min, Math.min(max, newValue));
        }
        onChange(newValue);
        setInputValue(newValue.toString());
    };

    return (
        <div className="flex flex-col gap-2 w-full">
            {label && (
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {label}
                </label>
            )}
            <div className="flex items-center gap-4">
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    onChange={handleSliderChange}
                    disabled={disabled}
                    className="flex-grow h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary dark:bg-gray-700"
                />
                <div className="flex items-center gap-1 w-24">
                    <input
                        type="number"
                        value={inputValue}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        disabled={disabled}
                        className="w-full px-2 py-1 text-sm border rounded focus:ring-1 focus:ring-primary outline-none dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                    />
                    {unit && <span className="text-sm text-gray-500">{unit}</span>}
                </div>
            </div>
        </div>
    );
};
