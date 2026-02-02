import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string | React.ReactNode;
    children: React.ReactNode;
    footer?: React.ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
    disableAnimation?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    footer,
    size = 'md',
    disableAnimation = false,
}) => {
    const modalRef = useRef<HTMLDivElement>(null);

    // Close on escape key
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    // Close on click outside
    const handleBackdropClick = (e: React.MouseEvent) => {
        if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
            onClose();
        }
    };

    if (!isOpen) return null;

    const sizeClasses = {
        sm: 'max-w-md',
        md: 'max-w-lg',
        lg: 'max-w-4xl',
        xl: 'max-w-6xl',
        full: 'max-w-full m-4'
    };

    const modalContent = (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={(e) => {
                e.stopPropagation();
                handleBackdropClick(e);
            }}
        >
            <div
                ref={modalRef}
                onClick={(e) => e.stopPropagation()}
                className={`bg-white rounded-xl shadow-2xl w-full mx-4 md:mx-0 flex flex-col max-h-[90vh] ${disableAnimation ? '' : 'animate-in fade-in zoom-in-95 duration-200'} ${sizeClasses[size]}`}
                role="dialog"
                aria-modal="true"
                style={{
                    backgroundColor: 'var(--secondary-color, #ffffff)',
                    fontFamily: 'var(--font-general, sans-serif)',
                    color: 'var(--text-main, #111827)'
                }}
            >
                {/* Header */}
                <div
                    className="flex justify-between items-center px-6 py-4 rounded-t-xl border-b"
                    style={{
                        backgroundColor: 'var(--primary-color)',
                        borderColor: 'var(--tertiary-color, #e5e7eb)'
                    }}
                >
                    <h2
                        className="font-semibold text-lg"
                        style={{
                            fontFamily: 'var(--font-title, sans-serif)',
                            color: '#ffffff'
                        }}
                    >
                        {title}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-white/80 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
                        aria-label="Close modal"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-1">
                    {children}
                </div>

                {/* Footer */}
                {footer && (
                    <div
                        className="px-6 py-4 border-t flex justify-end gap-3 rounded-b-xl bg-gray-50/50"
                        style={{
                            borderColor: 'var(--tertiary-color, #e5e7eb)'
                        }}
                    >
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};
