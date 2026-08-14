import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface BurndownData {
    date: string;
    ideal: number;
    actual: number | null;
    scope: number;
}

interface BurndownChartProps {
    data: BurndownData[];
    height?: number;
    width?: number | string;
}

export const BurndownChart: React.FC<BurndownChartProps> = ({ data, height = 200 }) => {
    const { t } = useTranslation(['kanban']);
    const { points, idealPoints, maxPoints, daysCount } = useMemo(() => {
        if (!data || data.length === 0) return { points: '', idealPoints: '', maxPoints: 100, daysCount: 0 };

        const max = Math.max(...data.map(d => Math.max(d.ideal, d.actual || 0, d.scope)));
        const count = data.length;

        const getX = (index: number) => (index / (count - 1)) * 100;
        const getY = (value: number) => 100 - (value / max) * 100;

        const p = data
            .map((d, i) => d.actual !== null ? `${getX(i)},${getY(d.actual)}` : null)
            .filter(Boolean)
            .join(' ');

        const i = data
            .map((d, i) => `${getX(i)},${getY(d.ideal)}`)
            .join(' ');

        return { points: p, idealPoints: i, maxPoints: max, daysCount: count };
    }, [data]);

    if (!data.length) return <div className="text-center text-gray-400 text-xs">{t('kanban:workspace.metrics.noData')}</div>;

    return (
        <div className="w-full relative" style={{ height }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                {/* Grid Lines */}
                <line x1="0" y1="0" x2="100" y2="0" stroke="#e5e7eb" strokeWidth="0.5" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="#e5e7eb" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
                <line x1="0" y1="100" x2="100" y2="100" stroke="#e5e7eb" strokeWidth="0.5" />

                {/* Ideal Line (Dashed Gray) */}
                <polyline
                    fill="none"
                    stroke="#9ca3af"
                    strokeWidth="1"
                    strokeDasharray="2"
                    points={idealPoints}
                    vectorEffect="non-scaling-stroke"
                />

                {/* Actual Line (Blue) */}
                <polyline
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2"
                    points={points}
                    vectorEffect="non-scaling-stroke"
                />

                {/* Dots for Actual */}
                {data.map((d, i) => d.actual !== null && (
                    <circle
                        key={i}
                        cx={`${(i / (daysCount - 1)) * 100}%`}
                        cy={`${100 - (d.actual / maxPoints) * 100}%`}
                        r="3"
                        fill="#2563eb"
                        className="hover:scale-150 transition-transform cursor-pointer"
                    >
                        <title>{`${t('kanban:workspace.metrics.day')} ${i + 1}: ${d.actual} ${t('kanban:workspace.metrics.pts')}`}</title>
                    </circle>
                ))}
            </svg>

            {/* Axis Labels (Simple) */}
            <div className="absolute inset-x-0 bottom-[-20px] flex justify-between text-[10px] text-gray-500">
                <span>{t('kanban:workspace.metrics.day')} 1</span>
                <span>{t('kanban:workspace.metrics.day')} {daysCount}</span>
            </div>
            <div className="absolute inset-y-0 left-[-25px] flex flex-col justify-between text-[10px] text-gray-500">
                <span>{maxPoints}</span>
                <span>0</span>
            </div>
        </div>
    );
};
