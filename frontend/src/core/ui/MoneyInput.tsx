import clsx from "clsx";
import React, { forwardRef } from "react";

interface MoneyInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
    label?: string;
    error?: string;
    value?: string | number; // Aceita number (raw) ou string formatada
    onChange: (value: string) => void; // Retorna o valor cru (ex: "1234.56") para persistência
}

export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(
    ({ label, error, className, value, onChange, disabled, ...props }, ref) => {
        // Máscara simplificada para BRL: aceita dígitos e formata visualmente
        // Para simplificar e evitar dependências pesadas, vamos fazer uma implementação controlada simples
        // ou usar o Intl.NumberFormat no blur.

        // Abordagem mais robusta para "Money" sem libs pesadas:
        // User digita apenas números, formatamos visualmente como BRL.

        const formatCurrency = (val: string | number | undefined) => {
            if (val === undefined || val === null || val === "") return "";
            const cleanVal = typeof val === "number" ? val : parseFloat(String(val).replace(/[^0-9.-]/g, ""));
            if (isNaN(cleanVal)) return "";
            return new Intl.NumberFormat("pt-BR", {
                style: "currency",
                currency: "BRL",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }).format(cleanVal);
        };

        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const rawValue = e.target.value.replace(/\D/g, "");
            const decimalValue = (Number(rawValue) / 100).toFixed(2);
            onChange(decimalValue);
        };

        // Valor de display
        const displayValue = value !== undefined && value !== null ? formatCurrency(value) : "";

        return (
            <div className="w-full">
                {label && (
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        {label}
                    </label>
                )}
                <div className="relative">
                    <input
                        {...props}
                        ref={ref}
                        type="text"
                        inputMode="numeric"
                        value={displayValue}
                        onChange={handleChange}
                        disabled={disabled}
                        className={clsx(
                            "block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm",
                            "disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500",
                            error && "border-red-300 text-red-900 placeholder-red-300 focus:border-red-500 focus:ring-red-500",
                            className
                        )}
                    />
                </div>
                {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
            </div>
        );
    }
);

MoneyInput.displayName = "MoneyInput";
