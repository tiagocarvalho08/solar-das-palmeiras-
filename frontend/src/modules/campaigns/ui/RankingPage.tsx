import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Trophy, Users, BarChart3 } from 'lucide-react';
import { Button, useToast } from '../../../core/ui';
import { campaignsApi } from '../api/campaignsApi';
import type { RankingData, RankingGroup, RankingGoal } from '../api/campaignsApi';
import { driveApi } from '../../drive/api/driveApi';

/** Formata data para DD/MM/YYYY */
const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Retorna o score máximo de um grupo  */
const maxScore = (goals: RankingGoal[]) => {
    const scores = goals.map((g) => parseFloat(g.score) || 0);
    return Math.max(...scores, 1);
};

/** Ajusta cor hex para ser mais clara ou escura */
const adjustColor = (hex: string, amount: number) => {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map((ch) => ch + ch).join('');
    const num = parseInt(c, 16);
    const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
    const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
};

// ─── Score bar para um participante ───
const ScoreBar: React.FC<{
    goal: RankingGoal;
    maxVal: number;
    color1: string;
    color3: string;
    isTop3: boolean;
}> = ({ goal, maxVal, color1, color3, isTop3 }) => {
    const pct = Math.min(100, ((parseFloat(goal.score) || 0) / maxVal) * 100);
    return (
        <div
            className={`flex items-center gap-3 rounded-lg px-3 ${isTop3 ? 'py-3' : 'py-2'}`}
            style={{
                backgroundColor: isTop3 ? adjustColor(color1, 30) : 'rgba(255, 255, 255, 0.08)',
            }}
        >
            {/* Posição */}
            <div
                className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                style={{
                    backgroundColor: isTop3 ? color1 : 'rgba(255,255,255,0.15)',
                    color: color3,
                    fontSize: isTop3 ? '0.875rem' : '0.75rem',
                }}
            >
                {goal.rankingPosition?.toString().padStart(2, '0') ?? '--'}
            </div>

            {/* Nome + Barra */}
            <div className="flex-1 min-w-0">
                <div
                    className="text-sm font-semibold truncate mb-1"
                    style={{ color: color3, fontSize: isTop3 ? '0.875rem' : '0.8rem' }}
                >
                    {goal.participantName.toUpperCase()}
                </div>
                <div className="relative w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
                    <div
                        className="absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                            width: `${pct}%`,
                            background: `linear-gradient(90deg, ${adjustColor(color1, 60)}, ${color3})`,
                        }}
                    />
                </div>
            </div>

            {/* Score */}
            <div
                className="flex-shrink-0 text-right font-bold"
                style={{ color: color3, fontSize: isTop3 ? '1rem' : '0.85rem', minWidth: '60px' }}
            >
                {goal.score}
            </div>
        </div>
    );
};

// ─── Seção de grupo ───
const GroupSection: React.FC<{
    group: RankingGroup;
    startDate: string;
    endDate: string;
    color1: string;
    color2: string;
    color3: string;
}> = ({ group, startDate, endDate, color1, color2, color3 }) => {
    const max = maxScore(group.goals);

    // Divide em 2 colunas para exibir lado a lado
    const leftCol: RankingGoal[] = [];
    const rightCol: RankingGoal[] = [];
    group.goals.forEach((g, i) => {
        if (i % 2 === 0) leftCol.push(g);
        else rightCol.push(g);
    });

    return (
        <div className="mb-10">
            {/* Header do grupo */}
            <div className="text-center mb-4">
                <h2
                    className="text-2xl font-extrabold tracking-wide"
                    style={{ color: color3, textShadow: '0 2px 8px rgba(0,0,0,0.3)' }}
                >
                    <Users className="inline-block mr-2 mb-1" size={24} />
                    Ranking {group.groupType}
                </h2>
                <div className="w-20 h-1 mx-auto mt-1 rounded-full" style={{ backgroundColor: color2 }} />
                <p className="text-sm opacity-80 mt-1" style={{ color: color3 }}>
                    Venda por período: {fmtDate(startDate)} até {fmtDate(endDate)}
                </p>
            </div>

            {/* Grid 2 colunas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="flex flex-col gap-2">
                    {leftCol.map((g) => (
                        <ScoreBar
                            key={g.id}
                            goal={g}
                            maxVal={max}
                            color1={color1}
                            color3={color3}
                            isTop3={(g.rankingPosition ?? 99) <= 3}
                        />
                    ))}
                </div>
                <div className="flex flex-col gap-2">
                    {rightCol.map((g) => (
                        <ScoreBar
                            key={g.id}
                            goal={g}
                            maxVal={max}
                            color1={color1}
                            color3={color3}
                            isTop3={(g.rankingPosition ?? 99) <= 3}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

// ─── Card de Números Individuais do Participante ───
const MyNumbersCard: React.FC<{
    item: any; // IndividualNumber
    color2: string;
    color3: string;
}> = ({ item, color2, color3 }) => {
    const { t } = useTranslation(['campaigns']);

    const fmtDtTime = (d: string) =>
        new Date(d).toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

    return (
        <div
            className="rounded-xl p-5 shadow-2xl border border-white/10 backdrop-blur-md mb-6"
            style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderLeft: `4px solid ${color2}`
            }}
        >
            <div className="flex flex-wrap justify-between items-center gap-4">
                {/* Título e Grupo */}
                <div>
                    <h2 className="text-2xl font-black mb-1" style={{ color: color3 }}>
                        {item.participantName.toUpperCase()}
                    </h2>
                    <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: color3 }}>
                        <BarChart3 size={16} style={{ color: color2 }} />
                        {t('campaigns:myNumbers.title')} — {item.goalType}
                        <span className="opacity-40 font-normal">|</span>
                        <span className="opacity-70">{item.participantCode}</span>
                    </h3>
                    <p className="text-xs opacity-60 mt-1" style={{ color: color3 }}>
                        {item.groupName}
                    </p>
                </div>

                {/* Data de Atualização */}
                <div className="text-right">
                    <p className="text-[10px] uppercase tracking-widest opacity-60" style={{ color: color3 }}>
                        {t('campaigns:myNumbers.updatedAt')}
                    </p>
                    <p className="text-sm font-medium" style={{ color: color3 }}>
                        {fmtDtTime(item.updatedAt)}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                {/* Posição */}
                <div className="bg-white/5 rounded-lg p-3 text-center">
                    <p className="text-[10px] uppercase opacity-60 mb-1" style={{ color: color3 }}>{t('campaigns:myNumbers.position')}</p>
                    <p className="text-2xl font-black" style={{ color: color2 }}>
                        {item.rankingPosition ? `#${item.rankingPosition}` : '--'}
                    </p>
                </div>

                {/* Meta */}
                <div className="bg-white/5 rounded-lg p-3 text-center">
                    <p className="text-[10px] uppercase opacity-60 mb-1" style={{ color: color3 }}>{t('campaigns:myNumbers.goal')}</p>
                    <p className="text-xl font-bold" style={{ color: color3 }}>{item.goalValue || '--'}</p>
                </div>

                {/* Real */}
                <div className="bg-white/5 rounded-lg p-3 text-center">
                    <p className="text-[10px] uppercase opacity-60 mb-1" style={{ color: color3 }}>{t('campaigns:myNumbers.real')}</p>
                    <p className="text-xl font-bold" style={{ color: color3 }}>{item.score || '--'}</p>
                </div>

                {/* GAP */}
                <div className="bg-white/5 rounded-lg p-3 text-center">
                    <p className="text-[10px] uppercase opacity-60 mb-1" style={{ color: color3 }}>{t('campaigns:myNumbers.gap')}</p>
                    <p className="text-xl font-bold" style={{ color: color2 }}>{item.gapValue || '--'}</p>
                </div>
            </div>
        </div>
    );
};

// ─── Página principal ───
export const RankingPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const { t } = useTranslation(['campaigns', 'common']);
    const { error } = useToast();

    const [data, setData] = useState<RankingData | null>(null);
    const [myNumbers, setMyNumbers] = useState<any[]>([]); // IndividualNumber[]
    const [loading, setLoading] = useState(true);
    const [logoUrl, setLogoUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;
        loadRanking();
    }, [id]);

    const loadRanking = async () => {
        setLoading(true);
        try {
            const [rankingResult, numbersResult] = await Promise.all([
                campaignsApi.getActiveRanking(id!),
                campaignsApi.getMyNumbers(id!)
            ]);

            setData(rankingResult);
            setMyNumbers(numbersResult);

            // Resolve logo URL via Drive
            if (rankingResult.campaign.logoFileId) {
                const url = driveApi.getDownloadUrl(rankingResult.campaign.logoFileId);
                setLogoUrl(url);
            }
        } catch (err) {
            error(t('campaigns:errors.fetchOne'));
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
            </div>
        );
    }

    if (!data) return null;

    const { campaign, groups } = data;
    const c1 = campaign.color1;
    const c2 = campaign.color2;
    const c3 = campaign.color3;

    return (
        <div className="min-h-screen relative pb-10" style={{ background: `linear-gradient(135deg, ${c1} 0%, ${adjustColor(c1, -40)} 100%)` }}>
            {/* Decoração superior com cor2 */}
            <div
                className="absolute top-0 left-0 w-full h-40 opacity-40"
                style={{
                    background: `radial-gradient(ellipse at top right, ${c2} 0%, transparent 70%)`,
                }}
            />
            <div
                className="absolute top-0 right-0 w-64 h-64 opacity-30"
                style={{
                    background: `radial-gradient(circle, ${c2} 0%, transparent 70%)`,
                }}
            />

            {/* Conteúdo */}
            <div className="relative z-10 max-w-5xl mx-auto px-4 py-6">
                {/* Botão Voltar */}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.close()}
                    className="mb-4"
                    style={{ color: c3 }}
                >
                    <ArrowLeft size={16} className="mr-1" /> {t('common:close')}
                </Button>

                {/* Header com logo */}
                <div className="text-center mb-10">
                    {logoUrl && (
                        <div className="flex justify-center mb-4">
                            <img
                                src={logoUrl}
                                alt={campaign.name}
                                className="max-h-24 object-contain"
                                style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.3))' }}
                            />
                        </div>
                    )}
                    <h1
                        className="text-3xl md:text-5xl font-extrabold tracking-tight"
                        style={{ color: c3, textShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
                    >
                        <Trophy className="inline-block mr-3 mb-1" size={40} />
                        {campaign.name.toUpperCase()}
                    </h1>
                    <p className="text-sm mt-2 opacity-80 uppercase tracking-widest font-bold" style={{ color: c3 }}>
                        {fmtDate(campaign.startDate)} — {fmtDate(campaign.endDate)}
                    </p>
                </div>

                {/* Meus Números (Cards) */}
                <div className="mb-12">
                    {myNumbers.length > 0 ? (
                        myNumbers.map((item, idx) => (
                            <MyNumbersCard
                                key={idx}
                                item={item}
                                color2={c2}
                                color3={c3}
                            />
                        ))
                    ) : (
                        <div className="text-center py-6 px-4 bg-black/20 rounded-xl border border-white/5">
                            <p className="text-sm italic opacity-60" style={{ color: c3 }}>
                                {t('campaigns:myNumbers.unavailable')}
                            </p>
                        </div>
                    )}
                </div>

                {/* Seções de grupo */}
                {groups.length === 0 ? (
                    <div className="text-center py-16">
                        <BarChart3 size={48} className="mx-auto mb-3 opacity-50" style={{ color: c3 }} />
                        <p className="text-lg font-medium" style={{ color: c3 }}>
                            {t('campaigns:goals.noImports')}
                        </p>
                    </div>
                ) : (
                    groups.map((group) => (
                        <GroupSection
                            key={group.importId}
                            group={group}
                            startDate={campaign.startDate}
                            endDate={campaign.endDate}
                            color1={c1}
                            color2={c2}
                            color3={c3}
                        />
                    ))
                )}

                {/* Footer */}
                <div className="text-center mt-12 pb-8">
                    {logoUrl && (
                        <div className="flex justify-center mb-3">
                            <div
                                className="px-6 py-2 rounded-full"
                                style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
                            >
                                <img src={logoUrl} alt="logo" className="h-8 object-contain" />
                            </div>
                        </div>
                    )}
                    <p
                        className="text-lg font-black tracking-widest"
                        style={{ color: c3, textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}
                    >
                        BRAVO
                    </p>
                </div>
            </div>
        </div>
    );
};
