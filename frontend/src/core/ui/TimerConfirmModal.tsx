import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { AlertTriangle, Trash2, RefreshCw } from 'lucide-react';

interface TimerConfirmModalProps {
    isOpen: boolean;
    title: string;
    description: string;
    seconds?: number;
    actionType?: 'danger' | 'warning';
    onConfirm: () => void;
    onCancel: () => void;
}

export const TimerConfirmModal: React.FC<TimerConfirmModalProps> = ({
    isOpen,
    title,
    description,
    seconds = 20,
    actionType = 'danger',
    onConfirm,
    onCancel
}) => {
    const [timeLeft, setTimeLeft] = useState(seconds);

    useEffect(() => {
        if (!isOpen) {
            setTimeLeft(seconds);
            return;
        }

        if (timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [isOpen, timeLeft, seconds]);

    const isDanger = actionType === 'danger';
    const Icon = isDanger ? Trash2 : RefreshCw;
    const colorClass = isDanger ? 'text-red-500' : 'text-amber-500';
    const bgClass = isDanger ? 'bg-red-500' : 'bg-amber-500';

    return (
        <Modal isOpen={isOpen} onClose={onCancel} title="" size="sm">
            <div className="flex flex-col items-center text-center space-y-6 pt-4 pb-2 px-2">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center bg-opacity-10 mb-2 ${isDanger ? 'bg-red-500' : 'bg-amber-500'}`}>
                    <AlertTriangle className={`w-8 h-8 ${colorClass}`} />
                </div>
                
                <div>
                    <h2 className="text-xl font-bold mb-2 text-slate-800 dark:text-white">{title}</h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                        {description}
                    </p>
                </div>

                <div className="w-full space-y-4">
                    <div className={`text-4xl font-black font-mono tracking-tighter ${colorClass}`}>
                        {timeLeft}s
                    </div>
                    
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div 
                            className={`h-full ${bgClass} transition-all duration-1000 ease-linear`}
                            style={{ width: `${(timeLeft / seconds) * 100}%` }}
                        />
                    </div>
                </div>

                <div className="flex gap-3 w-full mt-6">
                    <Button variant="secondary" className="flex-1" onClick={onCancel}>
                        Cancelar
                    </Button>
                    <Button 
                        variant={isDanger ? 'danger' : 'primary'} 
                        className={`flex-1 flex items-center justify-center gap-2 ${!isDanger && 'bg-amber-500 hover:bg-amber-600 focus:ring-amber-500 border-amber-500'}`}
                        disabled={timeLeft > 0}
                        onClick={() => {
                            onConfirm();
                            onCancel();
                        }}
                    >
                        <Icon size={16} />
                        Confirmar
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
