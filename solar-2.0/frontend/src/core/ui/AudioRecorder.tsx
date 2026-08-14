import React, { useState, useEffect } from 'react';
import { Mic, Square } from 'lucide-react';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { Button } from './Button';
import { twMerge } from 'tailwind-merge';

interface AudioRecorderProps {
    onTranscriptionComplete: (text: string) => void;
    onStart?: () => void;
    uploadEndpoint: string;
    stopLabel?: string;
    stopIcon?: React.ReactNode;
    theme?: 'light' | 'dark';
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({
    onTranscriptionComplete,
    onStart,
    uploadEndpoint,
    stopLabel = 'Parar',
    stopIcon = <Square size={14} fill="currentColor" />,
    theme = 'light'
}) => {
    const {
        isRecording,
        recordingTime,
        audioBlob,
        startRecording,
        stopRecording,
        cancelRecording
    } = useAudioRecorder();

    const [isUploading, setIsUploading] = useState(false);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    useEffect(() => {
        if (audioBlob && !isRecording && !isUploading) {
            // Proteção: Ignora áudios com menos de 1 segundo
            if (recordingTime < 1) {
                console.warn('Gravação muito curta ignorada.');
                return;
            }
            handleUpload(audioBlob);
        }
    }, [audioBlob, isRecording, recordingTime]);

    const handleUpload = async (blob: Blob) => {
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', blob, 'recording.webm');

        try {
            const response = await fetch(uploadEndpoint, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) throw new Error('Falha no upload');

            const data = await response.json();
            onTranscriptionComplete(data.text);
        } catch (error) {
            console.error('Erro ao enviar áudio:', error);
            // Aqui poderíamos disparar um toast
        } finally {
            setIsUploading(false);
        }
    };

    if (isRecording) {
        return (
            <div className="flex items-center gap-4 bg-red-500/10 border border-red-500/30 p-2 px-4 rounded-xl animate-in fade-in zoom-in duration-300">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs font-mono text-red-500 font-bold">{formatTime(recordingTime)}</span>
                </div>
                
                <div className="flex-1 h-6 flex items-center justify-center gap-0.5 px-4">
                    {[...Array(8)].map((_, i) => (
                        <div 
                            key={i}
                            className="w-1 bg-red-500 rounded-full"
                            style={{ 
                                height: `${Math.random() * 100}%`,
                                animation: `wave 1s ease-in-out infinite ${i * 0.1}s`
                            }}
                        />
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <button 
                        onClick={cancelRecording}
                        className={twMerge(
                            "text-xs font-medium transition-colors",
                            theme === 'dark' ? "text-white/50 hover:text-white" : "text-gray-500 hover:text-gray-700"
                        )}
                    >
                        Cancelar
                    </button>
                    <Button 
                        size="sm" 
                        variant={stopLabel === 'Enviar' ? 'primary' : 'danger'}
                        onClick={stopRecording}
                        icon={stopIcon}
                        className={theme === 'dark' ? "bg-gradient-to-br from-indigo-500 to-purple-600 border-0 text-white shadow-lg" : ""}
                    >
                        {stopLabel}
                    </Button>
                </div>

                <style>{`
                    @keyframes wave {
                        0%, 100% { height: 20%; }
                        50% { height: 100%; }
                    }
                `}</style>
            </div>
        );
    }

    return (
        <button
            onClick={() => {
                startRecording();
                onStart?.();
            }}
            disabled={isUploading}
            className={twMerge(
                "w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-200",
                theme === 'dark' 
                    ? "bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border border-white/10"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                isUploading && "animate-pulse"
            )}
            title="Gravar Áudio"
        >
            {isUploading ? (
                <div className="w-4 h-4 border-2 border-gray-400 border-t-gray-600 rounded-full animate-spin" />
            ) : (
                <Mic size={20} />
            )}
        </button>
    );
};
