import { Switch } from "@headlessui/react"
import clsx from "clsx"

interface ToggleProps {
    label?: string
    checked: boolean
    onChange: (checked: boolean) => void
    disabled?: boolean
    description?: string
}

export function Toggle({ label, checked, onChange, disabled = false, description }: ToggleProps) {
    return (
        <div className="flex items-start justify-between">
            {(label || description) && (
                <span className="flex flex-col flex-1 mr-4">
                    {label && <span className={clsx("text-sm font-medium", disabled ? "text-gray-400" : "text-gray-900")}>{label}</span>}
                    {description && <span className="text-sm text-gray-500">{description}</span>}
                </span>
            )}
            <Switch
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                style={{
                    borderColor: checked ? 'var(--tertiary-color, #10b981)' : '#d1d5db',
                    backgroundColor: checked ? 'var(--tertiary-color, #10b981)' : 'transparent'
                }}
                className={clsx(
                    disabled && "opacity-50 cursor-not-allowed",
                    "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 mt-1"
                )}
            >
                <span
                    aria-hidden="true"
                    style={{ borderColor: checked ? 'var(--tertiary-color, #10b981)' : '#d1d5db' }}
                    className={clsx(
                        checked ? 'translate-x-5' : 'translate-x-0.5',
                        'pointer-events-none inline-block h-4 w-4 transform rounded-full !bg-white shadow ring-0 border-2 transition duration-200 ease-in-out'
                    )}
                />
            </Switch>
        </div>
    )
}
