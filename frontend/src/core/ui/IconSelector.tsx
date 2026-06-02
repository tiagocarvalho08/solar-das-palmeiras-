import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import * as Icons from 'lucide-react';
import { X, Search } from 'lucide-react';

interface IconSelectorProps {
    value: string;
    onChange: (iconName: string) => void;
}

export const IconSelector: React.FC<IconSelectorProps> = ({ value, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const buttonRef = useRef<HTMLButtonElement>(null);

    // Get all valid icons
    const iconList = useMemo(() => {
        return Object.keys(Icons)
            .filter(key => /^[A-Z]/.test(key)) // Only PascalCase (Components)
            .filter(key => key !== 'Icon' && key !== 'LucideIcon' && key !== 'LucideProps');
    }, []);

    const filteredIcons = useMemo(() => {
        return iconList.filter(iconName =>
            iconName.toLowerCase().includes(search.toLowerCase())
        );
    }, [iconList, search]);

    const CurrentIcon = (Icons as any)[value] || Icons.CircleDashed;

    const handleOpen = () => {
        if (buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            // Check if there is space below, otherwise show above (basic logic)
            const spaceBelow = window.innerHeight - rect.bottom;
            const showAbove = spaceBelow < 320; // Approx height of popup

            setPosition({
                top: showAbove ? rect.top - 324 : rect.bottom + 4,
                left: rect.left
            });
        }
        setIsOpen(!isOpen);
        setSearch('');
    };

    // Close on window resize to prevent floating mismatch
    useEffect(() => {
        const handleResize = () => setIsOpen(false);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                onClick={handleOpen}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium transition-colors shadow-sm hover:opacity-90 active:scale-95 text-white w-full relative z-0"
                style={{ backgroundColor: 'var(--primary-color)' }}
            >
                <CurrentIcon size={18} className="text-white" />
                <span className="text-sm truncate flex-1 text-left text-white">
                    {value || 'Select Icon'}
                </span>
            </button>

            {isOpen && createPortal(
                <div
                    style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 9999999, display: 'flex', flexDirection: 'column' }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Backdrop */}
                    <div
                        style={{ position: 'fixed', inset: 0, backgroundColor: 'transparent' }}
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                        }}
                    />

                    {/* Popover */}
                    <div
                        className="absolute shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col w-64 md:w-80 max-h-80 rounded-xl"
                        style={{
                            top: position.top,
                            left: position.left,
                            zIndex: 10000000, // Higher than wrapper
                            backgroundColor: 'var(--input-bg-color, #ffffff)'
                        }}
                    >
                        <div
                            className="p-3 border-b dark:border-gray-700 flex items-center gap-2"
                            style={{ backgroundColor: 'var(--primary-color)', color: 'white' }}
                        >
                            <Search size={16} className="text-white/70" />
                            <input
                                autoFocus
                                type="text"
                                placeholder="Search icons..."
                                className="bg-transparent border-none focus:ring-0 text-sm w-full text-white placeholder-white/50 outline-none"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            <button onClick={() => setIsOpen(false)} className="text-white/70 hover:text-white">
                                <X size={16} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-2 grid grid-cols-5 gap-1">
                            {filteredIcons.map(iconName => {
                                const IconComponent = (Icons as any)[iconName];
                                return (
                                    <button
                                        key={iconName}
                                        type="button"
                                        onClick={() => {
                                            onChange(iconName);
                                            setIsOpen(false);
                                        }}
                                        className={`p-2 rounded-lg flex items-center justify-center hover:bg-[var(--primary-color)] hover:text-white transition-colors ${value === iconName ? 'bg-[var(--primary-color)] text-white' : 'text-gray-600 dark:text-gray-300'}`}
                                        title={iconName}
                                    >
                                        <IconComponent size={20} />
                                    </button>
                                );
                            })}
                            {filteredIcons.length === 0 && (
                                <div className="col-span-5 text-center py-4 text-gray-400 text-xs">
                                    No icons found
                                </div>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};
