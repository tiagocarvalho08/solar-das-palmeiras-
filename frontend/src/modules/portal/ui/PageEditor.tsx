import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFieldMapper } from '../utils/useFieldMapper';
import { portalApi } from '../api/portalApi';
import { Button, Input, useToast, ConfirmDialog, IconSelector, ColorPicker, FontSelector, Modal, TextArea, Checkbox, Slider } from '../../../core/ui';
import { extractErrorMessage } from '../../../core/utils/error';
import { Save, Eye, Layout, Plus, GripVertical, Trash, Settings2, Image, CheckCircle, TrendingUp, Users, FileJson, Sparkles, Clock } from 'lucide-react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface PortalField {
    field_key: string;
    field_type: string;
    text_value?: string;
    image_id?: string;
}

interface PortalSession {
    id?: string;
    _tempId?: string;
    session_type: string;
    anchor_id?: string;
    fields: PortalField[];
}

interface PortalPage {
    id?: string;
    title: string;
    slug: string;
    status: string;
    is_public: boolean;
    sessions: PortalSession[];
}

interface SortableItemProps {
    id: string;
    session: PortalSession;
    onRemove: (id: string) => void;
    onEdit: (session: PortalSession) => void;
    onUpdateAnchor: (id: string, newAnchor: string) => void;
}

const SortableSession = ({ id, session, onRemove, onEdit, onUpdateAnchor }: SortableItemProps) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} className="mb-4 group relative">
            <div className="bg-white border rounded-xl shadow-sm hover:border-blue-300 transition-colors overflow-hidden">
                <div className="flex items-center justify-between p-3 border-b bg-gray-50">
                    <div className="flex items-center gap-3">
                        <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-1 hover:bg-gray-200 rounded">
                            <GripVertical className="w-4 h-4 text-gray-400" />
                        </div>
                        <span className="text-sm font-semibold capitalize bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                            {session.session_type}
                        </span>

                        <div className="flex items-center gap-1 ml-2 bg-gray-100 px-2 py-0.5 rounded border border-gray-200 group/anchor">
                            <span className="text-xs text-gray-400 select-none">#</span>
                            <input
                                type="text"
                                value={session.anchor_id || ''}
                                onChange={(e) => onUpdateAnchor(id, e.target.value)}
                                placeholder="anchor-id"
                                className="text-xs bg-transparent border-none focus:ring-0 p-0 text-gray-600 font-mono w-24 focus:w-40 transition-all placeholder-gray-300"
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="sm" onClick={() => onEdit(session)}>
                            <Settings2 className="w-4 h-4 mr-1" /> Configurar
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => onRemove(id)}>
                            <Trash className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
                <div className="p-4 bg-gray-50/50 min-h-[60px] flex items-center justify-center text-gray-400 italic text-sm">
                    {session.fields?.find((f: PortalField) => f.field_key === 'title')?.text_value || 'Sem título'}
                </div>
            </div>
        </div>
    );
};

export const PageEditor: React.FC<{ isNew?: boolean }> = ({ isNew }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation(['portal', 'common']);
    const { mapFieldsToProps } = useFieldMapper();

    const [page, setPage] = useState<PortalPage>({ title: '', slug: '', status: 'DRAFT', is_public: false, sessions: [] });
    const [loading, setLoading] = useState(!isNew);
    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const { success } = useToast();

    // JSON Editor State
    const [isJsonEditorOpen, setIsJsonEditorOpen] = useState(false);
    const [jsonEditorContent, setJsonEditorContent] = useState('');
    const [jsonEditorError, setJsonEditorError] = useState<string | null>(null);

    // AI Editor State
    const [isAiEditorOpen, setIsAiEditorOpen] = useState(false);
    const [aiInstruction, setAiInstruction] = useState('');
    const [aiLoading, setAiLoading] = useState(false);

    const openJsonEditor = async () => {
        try {
            if (id) {
                const { data } = await portalApi.getJsonPage(id);
                setJsonEditorContent(JSON.stringify(data, null, 2));
                setIsJsonEditorOpen(true);
                setJsonEditorError(null);
            }
        } catch (error) {
            console.error('Failed to load JSON', error);
            setErrorMsg('Falha ao carregar JSON da página.');
        }
    };

    const handleSaveJson = async () => {
        try {
            setJsonEditorError(null);
            const parsed = JSON.parse(jsonEditorContent);

            if (id) {
                await portalApi.updateJsonPage(id, parsed);
                success(t('common:notifications.saveSuccess'));
                setIsJsonEditorOpen(false);

                // Reload page data
                setLoading(true);
                const { data } = await portalApi.getAdminPage(id);
                setPage(data);
                setLoading(false);
            }
        } catch (error: any) {
            console.error('Failed to save JSON', error);
            if (error instanceof SyntaxError) {
                setJsonEditorError('JSON Inválido: Verifique a sintaxe.');
            } else {
                setJsonEditorError(extractErrorMessage(error, t));
            }
        }
    };

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // Definição dos templates de campos para cada tipo de sessão
    const SESSION_TEMPLATES: Record<string, PortalField[]> = {
        hero: [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Título Principal' },
            { field_key: 'titleFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'subtitle', field_type: 'TEXT', text_value: 'Subtítulo atraente aqui para engajar seu público.' },
            { field_key: 'subtitleFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'imageUrl', field_type: 'TEXT', text_value: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1600&q=80' },
            { field_key: 'ctaText', field_type: 'TEXT', text_value: 'Começar Agora' },
            { field_key: 'ctaFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'ctaLink', field_type: 'TEXT', text_value: '#' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'subtitleColor', field_type: 'COLOR', text_value: '#e5e7eb' },
            { field_key: 'btnColor', field_type: 'COLOR', text_value: '#2563eb' },
            { field_key: 'btnTextColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'showOverlay', field_type: 'BOOLEAN', text_value: 'true' },
            { field_key: 'overlayOpacity', field_type: 'TEXT', text_value: '60' },
        ],
        features: [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Nossas Funcionalidades' },
            { field_key: 'titleFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#111827' },
            { field_key: 'cardBgColor', field_type: 'COLOR', text_value: '#ffffff' },
            // Feat 1
            { field_key: 'feat1_title', field_type: 'TEXT', text_value: 'Alta Performance' },
            { field_key: 'feat1_titleFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'feat1_desc', field_type: 'TEXT', text_value: 'Sua plataforma rodando com a máxima velocidade sempre.' },
            { field_key: 'feat1_descFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'feat1_icon', field_type: 'TEXT', text_value: 'Zap' },
            { field_key: 'feat1_iconColor', field_type: 'COLOR', text_value: '#2563eb' },
            // Feat 2
            { field_key: 'feat2_title', field_type: 'TEXT', text_value: 'Segurança Total' },
            { field_key: 'feat2_titleFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'feat2_desc', field_type: 'TEXT', text_value: 'Dados criptografados e protegidos com tecnologia de ponta.' },
            { field_key: 'feat2_descFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'feat2_icon', field_type: 'TEXT', text_value: 'Shield' },
            { field_key: 'feat2_iconColor', field_type: 'COLOR', text_value: '#2563eb' },
            // Feat 3
            { field_key: 'feat3_title', field_type: 'TEXT', text_value: 'Suporte 24/7' },
            { field_key: 'feat3_titleFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'feat3_desc', field_type: 'TEXT', text_value: 'Nossa equipe está sempre pronta para te ajudar.' },
            { field_key: 'feat3_descFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'feat3_icon', field_type: 'TEXT', text_value: 'Headphones' },
            { field_key: 'feat3_iconColor', field_type: 'COLOR', text_value: '#2563eb' },
        ],
        banner: [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Título de Impacto' },
            { field_key: 'description', field_type: 'TEXT', text_value: 'Descrição curta para convencer o usuário.' },
            { field_key: 'ctaText', field_type: 'TEXT', text_value: 'Clique Aqui' },
            { field_key: 'ctaLink', field_type: 'TEXT', text_value: '#' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'descColor', field_type: 'COLOR', text_value: '#d1d5db' },
            { field_key: 'btnColor', field_type: 'COLOR', text_value: '#3b82f6' },
            { field_key: 'btnTextColor', field_type: 'COLOR', text_value: '#ffffff' },
        ],
        'card-grid': [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Nossos Serviços' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#111827' },
            { field_key: 'cardBgColor', field_type: 'COLOR', text_value: '#ffffff' },
            // Card 1
            { field_key: 'card_1_title', field_type: 'TEXT', text_value: 'Serviço 1' },
            { field_key: 'card_1_desc', field_type: 'TEXT', text_value: 'Descrição do serviço 1.' },
            { field_key: 'card_1_icon', field_type: 'TEXT', text_value: 'Zap' },
            { field_key: 'card_1_iconColor', field_type: 'COLOR', text_value: '#4f46e5' },
            // Card 2
            { field_key: 'card_2_title', field_type: 'TEXT', text_value: 'Serviço 2' },
            { field_key: 'card_2_desc', field_type: 'TEXT', text_value: 'Descrição do serviço 2.' },
            { field_key: 'card_2_icon', field_type: 'TEXT', text_value: 'Shield' },
            { field_key: 'card_2_iconColor', field_type: 'COLOR', text_value: '#4f46e5' },
            // Card 3
            { field_key: 'card_3_title', field_type: 'TEXT', text_value: 'Serviço 3' },
            { field_key: 'card_3_desc', field_type: 'TEXT', text_value: 'Descrição do serviço 3.' },
            { field_key: 'card_3_icon', field_type: 'TEXT', text_value: 'Smile' },
            { field_key: 'card_3_iconColor', field_type: 'COLOR', text_value: '#4f46e5' },
            // Card 4
            { field_key: 'card_4_title', field_type: 'TEXT', text_value: 'Serviço 4' },
            { field_key: 'card_4_desc', field_type: 'TEXT', text_value: 'Descrição do serviço 4.' },
            { field_key: 'card_4_icon', field_type: 'TEXT', text_value: 'Settings' },
            { field_key: 'card_4_iconColor', field_type: 'COLOR', text_value: '#4f46e5' },
            // Card 5
            { field_key: 'card_5_title', field_type: 'TEXT', text_value: 'Serviço 5' },
            { field_key: 'card_5_desc', field_type: 'TEXT', text_value: 'Descrição do serviço 5.' },
            { field_key: 'card_5_icon', field_type: 'TEXT', text_value: 'Users' },
            { field_key: 'card_5_iconColor', field_type: 'COLOR', text_value: '#4f46e5' },
            // Card 6
            { field_key: 'card_6_title', field_type: 'TEXT', text_value: 'Serviço 6' },
            { field_key: 'card_6_desc', field_type: 'TEXT', text_value: 'Descrição do serviço 6.' },
            { field_key: 'card_6_icon', field_type: 'TEXT', text_value: 'Search' },
            { field_key: 'card_6_iconColor', field_type: 'COLOR', text_value: '#4f46e5' },
        ],
        testimonials: [
            { field_key: 'title', field_type: 'TEXT', text_value: 'O que dizem sobre nós' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#111827' },
            { field_key: 'cardBgColor', field_type: 'COLOR', text_value: '#ffffff' },
            // Testimonial 1
            { field_key: 'testim_1_name', field_type: 'TEXT', text_value: 'João Silva' },
            { field_key: 'testim_1_role', field_type: 'TEXT', text_value: 'CEO da Empresa X' },
            { field_key: 'testim_1_text', field_type: 'TEXT', text_value: 'Excelente serviço, super recomendo!' },
            { field_key: 'testim_1_avatar', field_type: 'TEXT', text_value: 'https://i.pravatar.cc/150?u=1' },
            // Testimonial 2
            { field_key: 'testim_2_name', field_type: 'TEXT', text_value: 'Maria Souza' },
            { field_key: 'testim_2_role', field_type: 'TEXT', text_value: 'Diretora de Marketing' },
            { field_key: 'testim_2_text', field_type: 'TEXT', text_value: 'Mudou nosso negócio para melhor.' },
            { field_key: 'testim_2_avatar', field_type: 'TEXT', text_value: 'https://i.pravatar.cc/150?u=2' },
            // Testimonial 3
            { field_key: 'testim_3_name', field_type: 'TEXT', text_value: 'Carlos Pereira' },
            { field_key: 'testim_3_role', field_type: 'TEXT', text_value: 'CTO' },
            { field_key: 'testim_3_text', field_type: 'TEXT', text_value: 'A plataforma é robusta e confiável.' },
            { field_key: 'testim_3_avatar', field_type: 'TEXT', text_value: 'https://i.pravatar.cc/150?u=3' },
            // Testimonial 4
            { field_key: 'testim_4_name', field_type: 'TEXT', text_value: 'Ana Clara' },
            { field_key: 'testim_4_role', field_type: 'TEXT', text_value: 'Gerente de Produto' },
            { field_key: 'testim_4_text', field_type: 'TEXT', text_value: 'Facilitou muito nosso dia a dia.' },
            { field_key: 'testim_4_avatar', field_type: 'TEXT', text_value: 'https://i.pravatar.cc/150?u=4' },
            // Testimonial 5
            { field_key: 'testim_5_name', field_type: 'TEXT', text_value: 'Pedro Santos' },
            { field_key: 'testim_5_role', field_type: 'TEXT', text_value: 'Designer' },
            { field_key: 'testim_5_text', field_type: 'TEXT', text_value: 'Interface intuitiva e bonita.' },
            { field_key: 'testim_5_avatar', field_type: 'TEXT', text_value: 'https://i.pravatar.cc/150?u=5' },
            // Testimonial 6
            { field_key: 'testim_6_name', field_type: 'TEXT', text_value: 'Juliana Costa' },
            { field_key: 'testim_6_role', field_type: 'TEXT', text_value: 'Analista de Vendas' },
            { field_key: 'testim_6_text', field_type: 'TEXT', text_value: 'Aumentamos nossas vendas em 30%.' },
            { field_key: 'testim_6_avatar', field_type: 'TEXT', text_value: 'https://i.pravatar.cc/150?u=6' },
        ],
        menu: [
            { field_key: 'logoUrl', field_type: 'TEXT', text_value: 'https://via.placeholder.com/150x50?text=Logo' },
            { field_key: 'fontFamily', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'textColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'companyName', field_type: 'TEXT', text_value: 'Minha Empresa' },
            { field_key: 'companyNameColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'companyNameFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'companyNameSize', field_type: 'TEXT', text_value: 'text-xl' },
            { field_key: 'btnColor', field_type: 'COLOR', text_value: '#2563eb' },
            { field_key: 'btnTextColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'ctaText', field_type: 'TEXT', text_value: 'Fale Conosco' },
            { field_key: 'ctaLink', field_type: 'TEXT', text_value: '#' },
            { field_key: 'link_1_label', field_type: 'TEXT', text_value: 'Início' },
            { field_key: 'link_1_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'link_2_label', field_type: 'TEXT', text_value: 'Sobre' },
            { field_key: 'link_2_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'link_3_label', field_type: 'TEXT', text_value: 'Serviços' },
            { field_key: 'link_3_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'link_4_label', field_type: 'TEXT', text_value: 'Contato' },
            { field_key: 'link_4_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'isSticky', field_type: 'TEXT', text_value: 'true' },
        ],
        'checklist': [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Por que nos escolher?' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#111827' },
            { field_key: 'titleFont', field_type: 'FONT', text_value: 'Inter' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'item_1', field_type: 'TEXT', text_value: 'Alta disponibilidade e performance' },
            { field_key: 'item_2', field_type: 'TEXT', text_value: 'Suporte técnico especializado 24/7' },
            { field_key: 'item_3', field_type: 'TEXT', text_value: 'Segurança de dados de ponta a ponta' },
            { field_key: 'item_4', field_type: 'TEXT', text_value: 'Integração fácil com outras ferramentas' },
            { field_key: 'iconColor', field_type: 'COLOR', text_value: '#10b981' },
            { field_key: 'textColor', field_type: 'COLOR', text_value: '#374151' },
        ],
        'split-content': [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Transforme seu negócio' },
            { field_key: 'description', field_type: 'TEXT', text_value: 'Nossa solução oferece as ferramentas necessárias para escalar sua operação com eficiência.' },
            { field_key: 'imageUrl', field_type: 'TEXT', text_value: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80' },
            { field_key: 'ctaText', field_type: 'TEXT', text_value: 'Saiba Mais' },
            { field_key: 'ctaLink', field_type: 'TEXT', text_value: '#' },
            { field_key: 'imagePosition', field_type: 'TEXT', text_value: 'right' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'textColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'btnColor', field_type: 'COLOR', text_value: '#2563eb' },
            { field_key: 'btnTextColor', field_type: 'COLOR', text_value: '#ffffff' },
        ],
        'stats': [
            { field_key: 'stat_1_number', field_type: 'TEXT', text_value: '+10k' },
            { field_key: 'stat_1_label', field_type: 'TEXT', text_value: 'Clientes Satisfeitos' },
            { field_key: 'stat_2_number', field_type: 'TEXT', text_value: '99.9%' },
            { field_key: 'stat_2_label', field_type: 'TEXT', text_value: 'Uptime Garantido' },
            { field_key: 'stat_3_number', field_type: 'TEXT', text_value: '24/7' },
            { field_key: 'stat_3_label', field_type: 'TEXT', text_value: 'Suporte' },
            { field_key: 'stat_4_number', field_type: 'TEXT', text_value: '50+' },
            { field_key: 'stat_4_label', field_type: 'TEXT', text_value: 'Países Atendidos' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'numberColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'labelColor', field_type: 'COLOR', text_value: '#9ca3af' },
        ],
        'footer-menu': [
            { field_key: 'logoUrl', field_type: 'TEXT', text_value: 'https://via.placeholder.com/150x50?text=Logo' },
            { field_key: 'description', field_type: 'TEXT', text_value: 'Sua empresa de confiança para soluções digitais.' },
            { field_key: 'col_1_title', field_type: 'TEXT', text_value: 'Produto' },
            { field_key: 'col_1_link_1_label', field_type: 'TEXT', text_value: 'Funcionalidades' },
            { field_key: 'col_1_link_1_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'col_1_link_2_label', field_type: 'TEXT', text_value: 'Preços' },
            { field_key: 'col_1_link_2_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'col_2_title', field_type: 'TEXT', text_value: 'Empresa' },
            { field_key: 'col_2_link_1_label', field_type: 'TEXT', text_value: 'Sobre Nós' },
            { field_key: 'col_2_link_1_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'col_2_link_2_label', field_type: 'TEXT', text_value: 'Carreiras' },
            { field_key: 'col_2_link_2_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'col_3_title', field_type: 'TEXT', text_value: 'Recursos' },
            { field_key: 'col_3_link_1_label', field_type: 'TEXT', text_value: 'Blog' },
            { field_key: 'col_3_link_1_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'col_3_link_2_label', field_type: 'TEXT', text_value: 'Ajuda' },
            { field_key: 'col_3_link_2_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#000000' },
            { field_key: 'textColor', field_type: 'COLOR', text_value: '#d1d5db' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#ffffff' },
        ],
        'team': [
            { field_key: 'member_1_name', field_type: 'TEXT', text_value: 'Ana Silva' },
            { field_key: 'member_1_role', field_type: 'TEXT', text_value: 'CEO & Founder' },
            { field_key: 'member_1_avatar', field_type: 'TEXT', text_value: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80' },
            { field_key: 'member_1_bio', field_type: 'TEXT', text_value: 'Apaixonada por tecnologia e inovação.' },
            { field_key: 'member_1_linkedin', field_type: 'TEXT', text_value: 'https://linkedin.com' },
            { field_key: 'member_2_name', field_type: 'TEXT', text_value: 'Carlos Souza' },
            { field_key: 'member_2_role', field_type: 'TEXT', text_value: 'CTO' },
            { field_key: 'member_2_avatar', field_type: 'TEXT', text_value: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80' },
            { field_key: 'member_2_bio', field_type: 'TEXT', text_value: 'Liderando a equipe técnica com excelência.' },
            { field_key: 'member_2_linkedin', field_type: 'TEXT', text_value: 'https://linkedin.com' },
            { field_key: 'member_3_name', field_type: 'TEXT', text_value: 'Mariana Costa' },
            { field_key: 'member_3_role', field_type: 'TEXT', text_value: 'Head of Product' },
            { field_key: 'member_3_avatar', field_type: 'TEXT', text_value: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80' },
            { field_key: 'member_3_bio', field_type: 'TEXT', text_value: 'Focada na melhor experiência do usuário.' },
            { field_key: 'member_3_linkedin', field_type: 'TEXT', text_value: 'https://linkedin.com' },
            { field_key: 'cardBgColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'nameColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'roleColor', field_type: 'COLOR', text_value: '#2563eb' },
        ],
        footer: [
            { field_key: 'companyName', field_type: 'TEXT', text_value: 'Minha Empresa © 2024' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'textColor', field_type: 'COLOR', text_value: '#d1d5db' },
            { field_key: 'linkColor', field_type: 'COLOR', text_value: '#60a5fa' },
            { field_key: 'link_1_label', field_type: 'TEXT', text_value: 'Termos de Uso' },
            { field_key: 'link_1_url', field_type: 'TEXT', text_value: '#' },
            { field_key: 'link_2_label', field_type: 'TEXT', text_value: 'Privacidade' },
            { field_key: 'link_2_url', field_type: 'TEXT', text_value: '#' },
        ],
        'module-embed': [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Explorar Módulo' },
            { field_key: 'route', field_type: 'TEXT', text_value: '/kanban' },
        ],
        faq: [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Perguntas Frequentes' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#111827' },
            { field_key: 'subtitle', field_type: 'TEXT', text_value: 'Tire suas dúvidas sobre nossa plataforma.' },
            { field_key: 'textColor', field_type: 'COLOR', text_value: '#4b5563' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'questionColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'answerColor', field_type: 'COLOR', text_value: '#4b5563' },
            { field_key: 'faq_count', field_type: 'TEXT', text_value: '3' },
            { field_key: 'item_1_question', field_type: 'TEXT', text_value: 'Como funcionam os planos?' },
            { field_key: 'item_1_answer', field_type: 'TEXT', text_value: 'Nossos planos são flexíveis e podem ser cancelados a qualquer momento.' },
            { field_key: 'item_2_question', field_type: 'TEXT', text_value: 'Posso testar grátis?' },
            { field_key: 'item_2_answer', field_type: 'TEXT', text_value: 'Sim! Oferecemos 14 dias de teste gratuito.' },
            { field_key: 'item_3_question', field_type: 'TEXT', text_value: 'Preciso de cartão de crédito?' },
            { field_key: 'item_3_answer', field_type: 'TEXT', text_value: 'Não para começar o teste gratuito.' },
            { field_key: 'footerLabel', field_type: 'TEXT', text_value: 'Mais dúvidas? clique aqui.' },
            { field_key: 'footerUrl', field_type: 'TEXT', text_value: '' },
        ],
        pricing: [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Nossos Planos' },
            { field_key: 'titleColor', field_type: 'COLOR', text_value: '#111827' },
            { field_key: 'subtitle', field_type: 'TEXT', text_value: 'Escolha o plano ideal para sua empresa.' },
            { field_key: 'textColor', field_type: 'COLOR', text_value: '#4b5563' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#f9fafb' },
            { field_key: 'cardBgColor', field_type: 'COLOR', text_value: '#ffffff' },
            // Plan 1
            { field_key: 'plan_1_name', field_type: 'TEXT', text_value: 'Básico' },
            { field_key: 'plan_1_desc', field_type: 'TEXT', text_value: 'Para quem está começando.' },
            { field_key: 'plan_1_price_monthly', field_type: 'TEXT', text_value: 'R$ 49' },
            { field_key: 'plan_1_price_annual', field_type: 'TEXT', text_value: 'R$ 39' },
            { field_key: 'plan_1_features', field_type: 'TEXT', text_value: 'Até 5 usuários, 10GB Armazenamento, Suporte por Email' },
            { field_key: 'plan_1_cta', field_type: 'TEXT', text_value: 'Começar Agora' },
            { field_key: 'plan_1_link', field_type: 'TEXT', text_value: '#' },
            // Plan 2
            { field_key: 'plan_2_name', field_type: 'TEXT', text_value: 'Pro' },
            { field_key: 'plan_2_desc', field_type: 'TEXT', text_value: 'Para empresas em crescimento.' },
            { field_key: 'plan_2_price_monthly', field_type: 'TEXT', text_value: 'R$ 99' },
            { field_key: 'plan_2_price_annual', field_type: 'TEXT', text_value: 'R$ 79' },
            { field_key: 'plan_2_features', field_type: 'TEXT', text_value: 'Usuários Ilimitados, 100GB Armazenamento, Suporte Prioritário' },
            { field_key: 'plan_2_cta', field_type: 'TEXT', text_value: 'Escolher Pro' },
            { field_key: 'plan_2_link', field_type: 'TEXT', text_value: '#' },
            { field_key: 'plan_2_popular', field_type: 'BOOLEAN', text_value: 'true' },
            // Plan 3
            { field_key: 'plan_3_name', field_type: 'TEXT', text_value: 'Enterprise' },
            { field_key: 'plan_3_desc', field_type: 'TEXT', text_value: 'Para grandes operações.' },
            { field_key: 'plan_3_price_monthly', field_type: 'TEXT', text_value: 'Sob Consulta' },
            { field_key: 'plan_3_price_annual', field_type: 'TEXT', text_value: 'Sob Consulta' },
            { field_key: 'plan_3_features', field_type: 'TEXT', text_value: 'Tudo Ilimitado, Gerente de Conta Dedicado, SLA 99.9%' },
            { field_key: 'plan_3_cta', field_type: 'TEXT', text_value: 'Falar com Vendas' },
            { field_key: 'plan_3_link', field_type: 'TEXT', text_value: '#' },
        ],
        'cookie-consent': [
            { field_key: 'title', field_type: 'TEXT', text_value: 'Controle sua privacidade' },
            { field_key: 'text', field_type: 'TEXT', text_value: 'Nosso site usa cookies para melhorar a navegação e personalizar sua experiência.' },
            { field_key: 'acceptText', field_type: 'TEXT', text_value: 'Aceitar e Fechar' },
            { field_key: 'rejectText', field_type: 'TEXT', text_value: 'Rejeitar' },
            { field_key: 'policyText', field_type: 'TEXT', text_value: 'Política de Privacidade' },
            { field_key: 'policyLink', field_type: 'TEXT', text_value: '#' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: '#ffffff' },
            { field_key: 'textColor', field_type: 'COLOR', text_value: '#1f2937' },
            { field_key: 'btnColor', field_type: 'COLOR', text_value: '#2563eb' },
            { field_key: 'btnTextColor', field_type: 'COLOR', text_value: '#ffffff' },
        ],
        html: [
            { field_key: 'html_content', field_type: 'HTML', text_value: '<div style="width: 100%; padding: 40px; text-align: center; background: #f3f4f6; border-radius: 8px;">\n  <h2 style="color: #1f2937; margin-bottom: 8px;">Título em HTML</h2>\n  <p style="color: #4b5563;">Este é um componente que recebe <b>HTML puro</b>.</p>\n</div>' },
            { field_key: 'bgColor', field_type: 'COLOR', text_value: 'transparent' },
            { field_key: 'padding', field_type: 'TEXT', text_value: '0' },
        ]
    };

    useEffect(() => {
        if (!isNew && id) {
            portalApi.getAdminPage(id).then(res => {
                // Migração on-the-fly para adicionar campos faltantes em sessões antigas
                const sessionsWithMissingFields = res.data.sessions.map((session: PortalSession) => {
                    const template = SESSION_TEMPLATES[session.session_type];
                    if (!template) return session;

                    const existingKeys = new Set(session.fields.map(f => f.field_key));
                    const missingFields = template.filter(tf => !existingKeys.has(tf.field_key));

                    if (missingFields.length > 0) {
                        return {
                            ...session,
                            fields: [...session.fields, ...missingFields]
                        };
                    }
                    return session;
                });

                setPage({ ...res.data, sessions: sessionsWithMissingFields });
                setLoading(false);
            }).catch(err => {
                console.error('Falha ao carregar página:', err);
                setLoading(false);
            });
        }
    }, [id, isNew]);

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            setPage((prev) => {
                const oldIndex = prev.sessions.findIndex((s) => (s.id || s._tempId) === active.id);
                const newIndex = prev.sessions.findIndex((s) => (s.id || s._tempId) === over.id);
                return {
                    ...prev,
                    sessions: arrayMove(prev.sessions, oldIndex, newIndex),
                };
            });
        }
    };

    const addSession = (type: string) => {
        const template = SESSION_TEMPLATES[type] || [];
        // Deep copy para evitar mutações no template original
        const fields = JSON.parse(JSON.stringify(template));

        setPage(prev => {
            const count = prev.sessions.filter(s => s.session_type === type).length + 1;
            const newSession: PortalSession = {
                _tempId: `new-${Date.now()}`,
                session_type: type,
                anchor_id: `${type}_${count}`,
                fields
            };
            return {
                ...prev,
                sessions: [...prev.sessions, newSession]
            };
        });
    };

    const removeSession = (sessionId: string) => {
        if (activeSessionId === sessionId) {
            setActiveSessionId(null);
        }
        setPage(prev => ({
            ...prev,
            sessions: prev.sessions.filter(s => (s.id || s._tempId) !== sessionId)
        }));
    };

    const savePageData = async (pageData: any) => {
        try {
            const sessionsToSave = pageData.sessions.map((s: any) => {
                const { _tempId, ...rest } = s;
                // Se id começar com 'new-', remova-o pois é um ID temporário do frontend
                if (rest.id && rest.id.startsWith('new-')) {
                    delete rest.id;
                }
                return rest;
            });

            if (isNew) {
                const { data } = await portalApi.createPage({ title: pageData.title, slug: pageData.slug });
                await portalApi.updatePage(data.id, { sessions: sessionsToSave });
                navigate(`/portal/editor/${data.id}`);
            } else {
                await portalApi.updatePage(id!, {
                    title: pageData.title,
                    slug: pageData.slug,
                    status: pageData.status,
                    is_public: pageData.is_public,
                    sessions: sessionsToSave
                });
            }
            success(t('common:notifications.saveSuccess'));
        } catch (error: any) {
            console.error('Erro ao salvar página:', error);
            setErrorMsg(extractErrorMessage(error, t));
        }
    };

    const handleSave = async () => {
        await savePageData(page);
    };

    const handleAiGenerate = async () => {
        if (!aiInstruction.trim()) return;

        try {
            setAiLoading(true);
            const { data } = await portalApi.generateAiUpdate(id || 'new', aiInstruction, page.sessions);

            if (data && data.sessions) {
                const newPage = { ...page, sessions: data.sessions };
                setPage(newPage);
                success('Página atualizada com IA!');

                // Auto-save to ensure preview works and history is created
                await savePageData(newPage);

                setIsAiEditorOpen(false);
                setAiInstruction('');
            }
        } catch (err) {
            console.error(err);
            setErrorMsg(extractErrorMessage(err, t));
        } finally {
            setAiLoading(false);
        }
    };

    if (loading) return <div className="p-8">Carregando editor...</div>;

    return (
        <div className="flex flex-col h-screen bg-gray-100">
            {/* Header Redesenhado em Duas Linhas */}
            <div className="bg-white border-b shadow-md z-40">
                {/* Linha Superior: Info e Ação Principal */}
                <div className="px-6 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 flex-1">
                        <Input
                            value={page.title}
                            onChange={e => setPage({ ...page, title: e.target.value })}
                            placeholder="Título da Página"
                            className="max-w-md border-none text-2xl font-black focus:ring-0 bg-transparent"
                        />
                        <div className="flex items-center bg-gray-100 px-3 py-1 rounded-full border border-gray-200">
                            <span className="text-gray-400 text-xs font-mono">/p/</span>
                            <Input
                                value={page.slug}
                                onChange={e => setPage({ ...page, slug: e.target.value })}
                                placeholder="slug-da-pagina"
                                className="w-48 border-none text-gray-700 focus:ring-0 text-sm bg-transparent h-6 p-0 font-bold"
                            />
                        </div>
                    </div>
                    <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg px-8 py-6 rounded-2xl font-black transition-all hover:scale-105 active:scale-95 group">
                        <Save className="w-5 h-5 mr-3 group-hover:rotate-12 transition-transform" /> Salvar Alterações
                    </Button>
                </div>

                {/* Linha Inferior: Controles de Status e Ferramentas */}
                <div className="px-6 py-2 flex items-center justify-between bg-gray-50 border-t border-gray-100">
                    <div className="flex items-center gap-8">
                        {/* Visibilidade */}
                        <div className="flex items-center gap-3">
                            <span className="text-[10px] uppercase tracking-widest font-black text-gray-400">Visibilidade</span>
                            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-gray-200 shadow-sm">
                                <span className={`text-xs font-black ${page.is_public ? 'text-green-600' : 'text-gray-400'}`}>
                                    {page.is_public ? 'PÚBLICA' : 'PRIVADA'}
                                </span>
                                <button
                                    onClick={() => setPage({ ...page, is_public: !page.is_public })}
                                    className={`w-10 h-5 rounded-full transition-all duration-300 relative focus:outline-none ${page.is_public ? 'bg-green-500' : 'bg-gray-300'}`}
                                >
                                    <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-md transition-transform duration-300 ${page.is_public ? 'translate-x-5' : ''}`} />
                                </button>
                            </div>
                        </div>

                        {/* Status */}
                        <div className="flex items-center gap-3">
                            <span className="text-[10px] uppercase tracking-widest font-black text-gray-400">Status</span>
                            <select
                                value={page.status}
                                onChange={(e) => setPage({ ...page, status: e.target.value })}
                                className={`text-[10px] font-black uppercase px-4 py-1.5 rounded-full border focus:ring-0 cursor-pointer transition-all shadow-sm ${page.status === 'PUBLISHED'
                                    ? 'bg-green-100 text-green-800 border-green-300'
                                    : 'bg-amber-100 text-amber-800 border-amber-300'
                                    }`}
                            >
                                <option value="DRAFT">Rascunho</option>
                                <option value="PUBLISHED">Publicado</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" className="font-bold text-gray-500 hover:text-gray-900" onClick={() => navigate(`/portal/pages/${id}/history`)} disabled={isNew}>
                            <Clock className="w-4 h-4 mr-2" /> Histórico
                        </Button>
                        <div className="w-px h-4 bg-gray-300 mx-1" />
                        <Button variant="ghost" size="sm" className="font-bold text-purple-600 hover:text-purple-700 hover:bg-purple-50" onClick={() => setIsAiEditorOpen(true)}>
                            <Sparkles className="w-4 h-4 mr-2" /> IA Editor
                        </Button>
                        <Button variant="ghost" size="sm" className="font-bold text-gray-600 hover:text-gray-900" onClick={openJsonEditor}>
                            <FileJson className="w-4 h-4 mr-2" /> JSON Mode
                        </Button>
                        <Button variant="outline" size="sm" className="font-bold border-blue-200 text-blue-600 hover:bg-blue-50" onClick={() => window.open(`/p/${page.slug}`, '_blank')}>
                            <Eye className="w-4 h-4 mr-2" /> Visualizar
                        </Button>
                    </div>
                </div>
            </div>

            <Modal
                isOpen={isJsonEditorOpen}
                onClose={() => setIsJsonEditorOpen(false)}
                title="Editor Avançado de Página (JSON)"
                size="xl"
                footer={
                    <div className="flex justify-between items-center w-full">
                        <span className="text-xs text-red-500 font-bold">{jsonEditorError}</span>
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={() => setIsJsonEditorOpen(false)}>Cancelar</Button>
                            <Button onClick={handleSaveJson}>Salvar Alterações</Button>
                        </div>
                    </div>
                }
            >
                <div className="space-y-2">
                    <p className="text-sm text-gray-500">
                        Edite a estrutura completa da página. Cuidado: alterações inválidas podem quebrar a renderização.
                    </p>
                    <textarea
                        value={jsonEditorContent}
                        onChange={(e) => setJsonEditorContent(e.target.value)}
                        className="w-full h-[60vh] font-mono text-sm p-4 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none"
                        spellCheck={false}
                    />
                </div>

            </Modal >

            <Modal
                isOpen={isAiEditorOpen}
                onClose={() => setIsAiEditorOpen(false)}
                title="Editar com Inteligência Artificial"
                size="lg"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsAiEditorOpen(false)}>Cancelar</Button>
                        <Button
                            onClick={handleAiGenerate}
                            disabled={aiLoading || !aiInstruction.trim()}
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                            {aiLoading ? (
                                <>
                                    <Sparkles className="w-4 h-4 mr-2 animate-spin" /> Gerando...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4 mr-2" /> Gerar Alterações
                                </>
                            )}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 flex gap-3 text-sm text-purple-800">
                        <Sparkles className="w-5 h-5 text-purple-600 flex-shrink-0" />
                        <p>
                            Descreva o que você deseja mudar na página. A IA irá analisar a estrutura atual e propor as alterações.
                            <br /><span className="text-xs opacity-75">Ex: "Mude todos os títulos para azul", "Traduza o rodapé para Inglês", "Adicione um card de serviço sobre Consultoria".</span>
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Instrução</label>
                        <textarea
                            value={aiInstruction}
                            onChange={(e) => setAiInstruction(e.target.value)}
                            className="w-full h-32 p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            placeholder="Ex: Altere o título da seção Hero para 'Bem Vindo' e mude a cor de fundo para preto..."
                        />
                    </div>

                    <div className="border-t pt-4 mt-4">
                        <details className="group">
                            <summary className="text-xs text-gray-400 cursor-pointer list-none select-none hover:text-gray-600">
                                Ver Prompt do Sistema (Avançado)
                            </summary>
                            <div className="mt-2 text-xs font-mono bg-gray-50 p-3 rounded border text-gray-500 whitespace-pre-wrap">
                                {`// System Prompt is defined in PortalAiService.ts backend
// It instructs the AI to receive CURRENT JSON + USER INSTRUCTION
// And return { sessions: [...] } with updates.`}
                            </div>
                        </details>
                    </div>
                </div>
            </Modal>

            <div className="flex-1 flex overflow-hidden">
                {/* Biblioteca de Componentes */}
                <div className="w-72 bg-white border-r overflow-y-auto p-4 flex flex-col gap-4">
                    <h3 className="font-bold text-gray-500 text-xs uppercase tracking-wider mb-2">Biblioteca</h3>

                    <button onClick={() => addSession('html')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-purple-400 hover:bg-purple-50 transition-all text-left">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600"><FileJson className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">HTML Puro</span><span className="text-xs text-gray-400">Inserir código HTML customizado</span></div>
                    </button>

                    <button onClick={() => addSession('hero')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600"><Layout className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Hero Section</span><span className="text-xs text-gray-400">Banner principal com CTA</span></div>
                    </button>

                    <button onClick={() => addSession('features')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                        <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600"><Layout className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Features</span><span className="text-xs text-gray-400">Lista de benefícios</span></div>
                    </button>

                    <button onClick={() => addSession('banner')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center text-green-600"><Layout className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Banner CTA</span><span className="text-xs text-gray-400">Chamada para ação</span></div>
                    </button>

                    <button onClick={() => addSession('card-grid')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                        <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600"><Layout className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Grid de Cards</span><span className="text-xs text-gray-400">Cards com ícones</span></div>
                    </button>

                    <button onClick={() => addSession('testimonials')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                        <div className="w-10 h-10 bg-pink-100 rounded-lg flex items-center justify-center text-pink-600"><Layout className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Depoimentos</span><span className="text-xs text-gray-400">Prova social</span></div>
                    </button>

                    <button onClick={() => addSession('footer')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600"><Layout className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Rodapé</span><span className="text-xs text-gray-400">Links e Copyright</span></div>
                    </button>

                    <button onClick={() => addSession('module-embed')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600"><Layout className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Embebedar Módulo</span><span className="text-xs text-gray-400">Inserir tela de módulo</span></div>
                    </button>

                    <button onClick={() => addSession('menu')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                        <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center text-teal-600"><Layout className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Menu Superior</span><span className="text-xs text-gray-400">Logo e Links</span></div>
                    </button>

                    <h4 className="font-bold text-gray-900 mt-6 mb-3 px-1">Geral</h4>
                    <button onClick={() => addSession('split-content')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left mb-2">
                        <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600"><Image className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Texto + Imagem</span><span className="text-xs text-gray-400">Conteúdo dividido</span></div>
                    </button>
                    <button onClick={() => addSession('checklist')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left mb-2">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center text-green-600"><CheckCircle className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Checklist</span><span className="text-xs text-gray-400">Lista de benefícios</span></div>
                    </button>
                    <button onClick={() => addSession('stats')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left mb-2">
                        <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600"><TrendingUp className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Estatísticas</span><span className="text-xs text-gray-400">Números de impacto</span></div>
                    </button>
                    <button onClick={() => addSession('team')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left mb-2">
                        <div className="w-10 h-10 bg-pink-100 rounded-lg flex items-center justify-center text-pink-600"><Users className="w-5 h-5" /></div>
                        <div><span className="block font-semibold text-sm">Time</span><span className="text-xs text-gray-400">Cards de membros</span></div>
                    </button>
                    <button onClick={() => addSession('footer-menu')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left mb-2">
                        <div><span className="block font-semibold text-sm">Rodapé Completo</span><span className="text-xs text-gray-400">Colunas e Links</span></div>
                    </button>

                    <button onClick={() => addSession('pricing')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left mb-2">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center text-green-600"><span className="font-bold text-lg">$</span></div>
                        <div><span className="block font-semibold text-sm">Planos & Preços</span><span className="text-xs text-gray-400">Tabela de preços</span></div>
                    </button>

                    <button onClick={() => addSession('faq')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left mb-2">
                        <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center text-yellow-600"><span className="font-bold text-lg">?</span></div>
                        <div><span className="block font-semibold text-sm">FAQ</span><span className="text-xs text-gray-400">Perguntas frequentes</span></div>
                    </button>

                    <button onClick={() => addSession('cookie-consent')} className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left mb-2">
                        <div className="w-10 h-10 bg-gray-200 rounded-lg flex items-center justify-center text-gray-600"><span className="font-bold text-lg">C</span></div>
                        <div><span className="block font-semibold text-sm">Privacidade (Cookies)</span><span className="text-xs text-gray-400">Banner LGPD/GDPR</span></div>
                    </button>
                </div>

                {/* Canvas de Edição */}
                <div className="flex-1 overflow-y-auto p-12 bg-gray-50 flex justify-center">
                    <div className="w-full max-w-4xl">
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={page.sessions.map(s => (s.id || s._tempId) as string)}
                                strategy={verticalListSortingStrategy}
                            >
                                {page.sessions.length === 0 && (
                                    <div className="border-4 border-dashed rounded-3xl p-20 text-center flex flex-col items-center gap-4 text-gray-300">
                                        <Plus className="w-12 h-12" />
                                        <p className="text-xl">Arraste ou clique em um componente para começar</p>
                                    </div>
                                )}
                                {page.sessions.map((sess) => (
                                    <SortableSession
                                        key={sess.id || sess._tempId}
                                        id={(sess.id || sess._tempId) as string}
                                        session={sess}
                                        onRemove={removeSession}
                                        onEdit={(s) => setActiveSessionId((s.id || s._tempId) as string)}
                                        onUpdateAnchor={(id, newAnchor) => {
                                            const newSessions = [...page.sessions];
                                            const sessionIndex = newSessions.findIndex(s => (s.id || s._tempId) === id);
                                            if (sessionIndex >= 0) {
                                                newSessions[sessionIndex].anchor_id = newAnchor;
                                                setPage({ ...page, sessions: newSessions });
                                            }
                                        }}
                                    />
                                ))}
                            </SortableContext>
                        </DndContext>
                    </div>
                </div>

                {/* Painel de Propriedades */}
                {activeSessionId && (
                    <div className="w-96 bg-white border-l shadow-2xl z-20 flex flex-col h-full">
                        <div className="p-4 border-b flex items-center justify-between bg-gray-50">
                            <h3 className="font-bold">Propriedades</h3>
                            <Button variant="ghost" size="sm" onClick={() => setActiveSessionId(null)}>×</Button>
                        </div>
                        <div className="p-4 flex flex-col gap-4 overflow-y-auto flex-1">
                            {/* Fonte de Dados Control */}
                            {(() => {
                                const session = page.sessions.find(s => (s.id || s._tempId) === activeSessionId);
                                if (!session) return null;

                                const isJsonMode = session.fields.find(f => f.field_key === 'data_source_mode')?.text_value === 'json';
                                const jsonContent = session.fields.find(f => f.field_key === 'json_content')?.text_value;
                                const apiUrl = session.fields.find(f => f.field_key === 'api_url')?.text_value;
                                const useToken = session.fields.find(f => f.field_key === 'api_use_token')?.text_value === 'true';

                                const updateField = (key: string, value: string, type: string = 'TEXT') => {
                                    const newSessions = [...page.sessions];
                                    const sIdx = newSessions.findIndex(s => (s.id || s._tempId) === activeSessionId);
                                    const fieldIdx = newSessions[sIdx].fields.findIndex(f => f.field_key === key);

                                    if (fieldIdx >= 0) {
                                        newSessions[sIdx].fields[fieldIdx].text_value = value;
                                    } else {
                                        newSessions[sIdx].fields.push({ field_key: key, field_type: type, text_value: value });
                                    }
                                    setPage({ ...page, sessions: newSessions });
                                };

                                return (
                                    <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
                                        <div className="flex items-center gap-2 mb-4">
                                            <input
                                                type="checkbox"
                                                checked={isJsonMode}
                                                onChange={(e) => {
                                                    const isChecked = e.target.checked;
                                                    updateField('data_source_mode', isChecked ? 'json' : 'manual');

                                                    // Se ativar JSON e estiver vazio, preencher com dados atuais mapeados
                                                    if (isChecked && !jsonContent) {
                                                        const currentFields = session.fields.reduce((acc: any, f) => {
                                                            acc[f.field_key] = f.text_value;
                                                            return acc;
                                                        }, {});

                                                        // Mapear campos crus para props do componente
                                                        const mappedProps = mapFieldsToProps(session.session_type, currentFields);

                                                        // Exemplo de Submenu se for Menu
                                                        if (session.session_type === 'menu' && mappedProps.links && mappedProps.links.length > 0) {
                                                            mappedProps.links[0].items = [
                                                                { label: 'Submenu Exemplo 1', url: '#' },
                                                                { label: 'Submenu Exemplo 2', url: '#' }
                                                            ];
                                                        }

                                                        updateField('json_content', JSON.stringify(mappedProps, null, 2), 'JSON');
                                                    }
                                                }}
                                                className="w-4 h-4 text-blue-600 rounded"
                                            />
                                            <label className="text-sm font-bold text-blue-800">Usar Fonte de Dados Externa (JSON/API)</label>
                                        </div>

                                        {isJsonMode && (
                                            <div className="flex flex-col gap-3">
                                                <div>
                                                    <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Conteúdo JSON (Estático)</label>
                                                    <textarea
                                                        value={jsonContent || ''}
                                                        onChange={(e) => updateField('json_content', e.target.value, 'JSON')}
                                                        className="w-full h-32 p-2 text-xs font-mono border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                                        placeholder="{ ... }"
                                                    />

                                                    {session.session_type === 'menu' && (
                                                        <details className="mt-2 group">
                                                            <summary className="text-xs text-blue-600 cursor-pointer hover:underline list-none select-none flex items-center gap-1">
                                                                <span className="group-open:hidden">▶</span>
                                                                <span className="hidden group-open:inline">▼</span>
                                                                Ver Exemplo de Estrutura (Submenu)
                                                            </summary>
                                                            <div className="mt-2 bg-gray-50 p-2 rounded border border-gray-200">
                                                                <pre className="text-[10px] font-mono text-gray-600 overflow-x-auto whitespace-pre-wrap">
                                                                    {`{
  "logoUrl": "...",
  "links": [
    { "label": "Home", "url": "/" },
    {
      "label": "Serviços",
      "url": "#",
      "items": [
        { "label": "Consultoria", "url": "/consultoria" },
        { "label": "Desenvolvimento", "url": "/dev" }
      ]
    }
  ],
  "ctaText": "Contato",
  "ctaLink": "/contato"
}`}
                                                                </pre>
                                                            </div>
                                                        </details>
                                                    )}
                                                </div>

                                                <div className="relative">
                                                    <div className="absolute inset-0 flex items-center">
                                                        <div className="w-full border-t border-gray-300"></div>
                                                    </div>
                                                    <div className="relative flex justify-center text-sm">
                                                        <span className="px-2 bg-blue-50 text-gray-500">OU</span>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">URL da API (Dinâmico)</label>
                                                    <Input
                                                        value={apiUrl || ''}
                                                        onChange={(e) => updateField('api_url', e.target.value)}
                                                        placeholder="https://api.exemplo.com/dados"
                                                    />
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={useToken}
                                                        onChange={(e) => updateField('api_use_token', e.target.checked ? 'true' : 'false', 'BOOLEAN')}
                                                        className="w-4 h-4 text-blue-600 rounded"
                                                    />
                                                    <label className="text-xs text-gray-700">Enviar Token de Autenticação (Bear)</label>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}

                            {/* Campos Normais (Só exibe se NÃO estiver em modo JSON) */}
                            {page.sessions.find(s => (s.id || s._tempId) === activeSessionId)?.fields.map((field: PortalField, idx: number) => {
                                const session = page.sessions.find(s => (s.id || s._tempId) === activeSessionId);
                                if (!session) return null;

                                const isJsonMode = session.fields.find(f => f.field_key === 'data_source_mode')?.text_value === 'json';

                                if (isJsonMode) return null; // Esconde campos em modo JSON

                                const isColor = field.field_type === 'COLOR' || field.field_key.toLowerCase().includes('color');
                                const isFont = field.field_type === 'FONT' || field.field_key.toLowerCase().includes('font');
                                const isHtml = field.field_type === 'HTML' || field.field_key.toLowerCase().includes('html_content');
                                const isTextArea = isHtml || field.field_key.toLowerCase().includes('answer') || field.field_key.toLowerCase().includes('question') || field.field_key.toLowerCase().includes('description');
                                const isIcon = field.field_key.toLowerCase().includes('icon') && !field.field_key.toLowerCase().includes('color') && !field.field_key.includes('imageUrl');
                                const isBoolean = field.field_type === 'BOOLEAN' || field.field_key.startsWith('is_') || field.field_key.includes('show');
                                const isNumber = field.field_type === 'NUMBER' || field.field_key.toLowerCase().includes('opacity') || field.field_key.toLowerCase().includes('size');
                                // Ignorar campos de controle interno na lista normal
                                if (['data_source_mode', 'json_content', 'api_url', 'api_use_token'].includes(field.field_key)) return null;

                                // Lógica Especial: Esconder campos de FAQ que excedem o faq_count
                                if (session.session_type === 'faq' && field.field_key.startsWith('item_')) {
                                    const faqCountField = session.fields.find(f => f.field_key === 'faq_count');
                                    const faqCount = parseInt(faqCountField?.text_value || '3');
                                    const itemIdx = parseInt(field.field_key.split('_')[1]);
                                    if (itemIdx > faqCount) return null;
                                }


                                const handleFieldChange = (val: string) => {
                                    const newSessions = [...page.sessions];
                                    const sIdx = newSessions.findIndex(s => (s.id || s._tempId) === activeSessionId);
                                    const session = newSessions[sIdx];

                                    // Lógica Especial: Expansão Dinâmica de FAQ
                                    if (field.field_key === 'faq_count' && session.session_type === 'faq') {
                                        const newCount = parseInt(val) || 0;
                                        const currentFields = [...session.fields];

                                        for (let i = 1; i <= newCount; i++) {
                                            const questionKey = `item_${i}_question`;
                                            const answerKey = `item_${i}_answer`;

                                            if (!currentFields.find(f => f.field_key === questionKey)) {
                                                currentFields.push({ field_key: questionKey, field_type: 'TEXT', text_value: '' });
                                            }
                                            if (!currentFields.find(f => f.field_key === answerKey)) {
                                                currentFields.push({ field_key: answerKey, field_type: 'TEXT', text_value: '' });
                                            }
                                        }
                                        session.fields = currentFields;
                                    }

                                    session.fields[idx].text_value = val;
                                    setPage({ ...page, sessions: newSessions });
                                };

                                if (isColor) {
                                    return (
                                        <div key={idx} className="mb-2">
                                            <ColorPicker
                                                label={field.field_key.replace(/_/g, ' ')}
                                                value={field.text_value || '#ffffff'}
                                                onChange={handleFieldChange}
                                            />
                                        </div>
                                    );
                                }

                                if (isFont) {
                                    return (
                                        <div key={idx} className="mb-2">
                                            <FontSelector
                                                label={field.field_key.replace(/_/g, ' ')}
                                                value={field.text_value || 'Inter'}
                                                onChange={handleFieldChange}
                                            />
                                        </div>
                                    );
                                }

                                if (isIcon) {
                                    return (
                                        <div key={idx} className="mb-2">
                                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">
                                                {field.field_key.replace(/_/g, ' ')}
                                            </label>
                                            <IconSelector
                                                value={field.text_value || ''}
                                                onChange={handleFieldChange}
                                            />
                                        </div>
                                    );
                                }
                                if (isBoolean) {
                                    return (
                                        <div key={idx} className="mb-4">
                                            <Checkbox
                                                label={field.field_key.replace(/_/g, ' ')}
                                                checked={field.text_value === 'true'}
                                                onChange={(e) => handleFieldChange(e.target.checked ? 'true' : 'false')}
                                            />
                                        </div>
                                    );
                                }

                                if (isNumber) {
                                    return (
                                        <div key={idx} className="mb-4">
                                            <Slider
                                                label={field.field_key.replace(/_/g, ' ')}
                                                value={parseFloat(field.text_value || '0')}
                                                onChange={(val) => handleFieldChange(val.toString())}
                                                min={0}
                                                max={100}
                                                step={1}
                                            />
                                        </div>
                                    );
                                }

                                if (isTextArea) {
                                    return (
                                        <div key={idx} className="mb-2">
                                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">
                                                {field.field_key.replace(/_/g, ' ')}
                                            </label>
                                            <TextArea
                                                value={field.text_value || ''}
                                                onChange={(e: any) => handleFieldChange(e.target.value)}
                                                className="min-h-[120px] font-mono text-xs"
                                            />
                                        </div>
                                    );
                                }

                                return (
                                    <div key={idx} className="mb-2">
                                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">
                                            {field.field_key.replace(/_/g, ' ')}
                                        </label>
                                        <Input
                                            value={field.text_value || ''}
                                            onChange={(e: any) => handleFieldChange(e.target.value)}
                                        />
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
            </div>

            <ConfirmDialog
                isOpen={!!errorMsg}
                title="Erro ao Salvar"
                description={errorMsg || ''}
                confirmLabel="Entendi"
                onConfirm={() => setErrorMsg(null)}
                onCancel={() => setErrorMsg(null)}
                variant="danger"
            />
        </div>
    );
};
