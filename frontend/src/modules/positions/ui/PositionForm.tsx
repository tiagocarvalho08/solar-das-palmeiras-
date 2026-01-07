import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router-dom';
import { Input } from '../../../core/ui/Input';
import { TextArea } from '../../../core/ui/TextArea';
import { Button } from '../../../core/ui/Button';
import { positionsApi } from '../api/positionsApi';
import { ArrowLeft, Trash, Plus, Info } from 'lucide-react';
import { useToast } from '../../../core/ui/toast';
import { Section } from '../../../core/ui/Section';

// Schemas
const itemSchema = z.object({
    type: z.enum(['RESPONSIBILITY', 'TECH_SKILL', 'BEHAVIOR_SKILL', 'MANDATORY_REQ', 'DESIRABLE_REQ']),
    content: z.string().min(1, 'Conteúdo obrigatório'),
});

const baseSchema = z.object({
    name: z.string().min(1, 'Nome do cargo é obrigatório'),
    description: z.string().optional(),
    jobFamily: z.string().optional(),
    careerTrack: z.string().optional(),
    level: z.string().optional(),
    seniority: z.string().optional(),
    scope: z.string().optional(),
    autonomyDegree: z.string().optional(),
    decisionMakingDegree: z.string().optional(),
    progressionCriteria: z.string().optional(),
    evaluationCriteria: z.string().optional(),
    deliveryExpectations: z.string().optional(),
    minExperience: z.string().optional(),
    isPromotionEligible: z.boolean().default(true),
    workloadHoursDaily: z.preprocess(
        (val) => (val === '' ? undefined : val),
        z.coerce.number().min(1, 'Carga horária deve ser maior que 0').optional()
    ),
    validFrom: z.string().min(1, 'Data de início é obrigatória'),
    validTo: z.string().optional().nullable().or(z.literal('')),
    items: z.array(itemSchema).optional(),
});

// UI Schema separate arrays
const uiSchema = baseSchema.omit({ items: true }).extend({
    responsibilities: z.array(z.object({ content: z.string() })),
    techSkills: z.array(z.object({ content: z.string() })),
    behaviorSkills: z.array(z.object({ content: z.string() })),
    requirements: z.array(z.object({ content: z.string() })),
}).refine(data => {
    if (data.validTo && data.validFrom) {
        return new Date(data.validTo) >= new Date(data.validFrom);
    }
    return true;
}, {
    message: "Data fim deve ser maior ou igual à data início",
    path: ["validTo"],
});

type UiFormData = z.infer<typeof uiSchema>;

export const PositionForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = !!id;
    const { addToast } = useToast();

    const { register, control, handleSubmit, formState: { errors }, reset } = useForm<UiFormData>({
        resolver: zodResolver(uiSchema) as any,
        defaultValues: {
            isPromotionEligible: true,
            responsibilities: [],
            techSkills: [],
            behaviorSkills: [],
            requirements: [],
        }
    });

    useEffect(() => {
        if (isEdit) {
            loadData();
        }
    }, [id]);

    const loadData = async () => {
        try {
            const res = await positionsApi.getById(id!);
            const data = res.data;
            // Map items to separate arrays
            const responsibilities = data.items?.filter((i: any) => i.type === 'RESPONSIBILITY') || [];
            const techSkills = data.items?.filter((i: any) => i.type === 'TECH_SKILL') || [];
            const behaviorSkills = data.items?.filter((i: any) => i.type === 'BEHAVIOR_SKILL') || [];
            const requirements = data.items?.filter((i: any) => i.type === 'MANDATORY_REQ') || [];

            // Format dates yyyy-mm-dd
            const validFrom = data.validFrom ? new Date(data.validFrom).toISOString().split('T')[0] : '';
            const validTo = data.validTo ? new Date(data.validTo).toISOString().split('T')[0] : '';

            reset({
                ...data,
                workloadHoursDaily: data.workloadHoursDaily || undefined,
                progressionCriteria: data.progressionCriteria || '',
                evaluationCriteria: data.evaluationCriteria || '',
                minExperience: data.minExperience || '',
                deliveryExpectations: data.deliveryExpectations || '',
                scope: data.scope || '',
                autonomyDegree: data.autonomyDegree || '',
                decisionMakingDegree: data.decisionMakingDegree || '',
                description: data.description || '',
                validFrom,
                validTo,
                responsibilities,
                techSkills,
                behaviorSkills,
                requirements,
            });
        } catch (e) {
            console.error(e);
            addToast({ type: 'error', message: 'Erro ao carregar cargo' });
        }
    };

    const onSubmit = async (data: UiFormData) => {
        try {
            // Merge arrays back to items
            const items = [
                ...data.responsibilities.map(i => ({ type: 'RESPONSIBILITY', content: i.content })),
                ...data.techSkills.map(i => ({ type: 'TECH_SKILL', content: i.content })),
                ...data.behaviorSkills.map(i => ({ type: 'BEHAVIOR_SKILL', content: i.content })),
                ...data.requirements.map(i => ({ type: 'MANDATORY_REQ', content: i.content })),
            ];

            const payload: any = {
                ...data,
                items,
            };

            // Clean empty optional dates
            if (!payload.validTo) payload.validTo = null;

            // Remove UI specific arrays from payload
            delete payload.responsibilities;
            delete payload.techSkills;
            delete payload.behaviorSkills;
            delete payload.requirements;

            if (isEdit) {
                await positionsApi.update(id!, payload);
                addToast({ type: 'success', message: 'Cargo atualizado com sucesso!' });
            } else {
                await positionsApi.create(payload);
                addToast({ type: 'success', message: 'Cargo criado com sucesso!' });
            }
            navigate('/positions');
        } catch (error: any) {
            addToast({ type: 'error', message: error.response?.data?.message || 'Erro ao salvar' });
        }
    };

    // Helper for List Sections
    const ListSection = ({ name, title, placeholder }: { name: any, title: string, placeholder: string }) => {
        const { fields, append, remove } = useFieldArray({ control, name });
        return (
            <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">{title}</label>
                {fields.map((field, index) => (
                    <div key={field.id} className="flex gap-2">
                        <Input
                            {...register(`${name}.${index}.content` as any)}
                            placeholder={placeholder}
                        />
                        <Button type="button" variant="ghost" onClick={() => remove(index)}>
                            <Trash className="w-4 h-4 text-red-500" />
                        </Button>
                    </div>
                ))}
                <Button type="button" variant="secondary" size="sm" onClick={() => append({ content: '' })}>
                    <Plus className="w-4 h-4 mr-2" /> Adicionar
                </Button>
            </div>
        );
    };

    // Hint Component
    const FieldHint = ({ text }: { text: string }) => (
        <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
            <Info className="w-3 h-3" />
            <span>{text}</span>
        </div>
    );

    const onError = (errors: any) => {
        console.error('Form validation errors:', errors);
        const errorFields = Object.keys(errors).join(', ');
        addToast({ type: 'warning', message: `Verifique os campos: ${errorFields}` });
    };

    return (
        <div className="p-6 max-w-4xl mx-auto space-y-8">
            {/* ... header ... */}
            <div className="flex items-center gap-4 mb-6">
                <Button variant="ghost" onClick={() => navigate('/positions')}>
                    <ArrowLeft className="w-4 h-4" />
                </Button>
                <h1 className="text-2xl font-bold">{isEdit ? 'Editar Cargo' : 'Novo Cargo'}</h1>
            </div>

            <form onSubmit={handleSubmit(onSubmit as any, onError)} className="space-y-8">
                <Section title="Informações Básicas">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <Input label="Nome do Cargo" {...register('name')} error={errors.name?.message} />
                            <FieldHint text="Nome oficial do cargo (único na empresa)" />
                        </div>
                        <div>
                            <Input label="Família de Cargo" {...register('jobFamily')} />
                            <FieldHint text="Ex: Engenharia/Vendas" />
                        </div>
                        <div>
                            <Input label="Trilha de Carreira" {...register('careerTrack')} />
                            <FieldHint text="Ex: Gestão (Y-Manager) ou Técnica (Y-Specialist)" />
                        </div>
                        <div>
                            <Input label="Nível" {...register('level')} />
                            <FieldHint text="Ex: Júnior, Pleno, Sênior, Staff" />
                        </div>
                        <div>
                            <Input label="Senioridade" {...register('seniority')} />
                            <FieldHint text="Grau de experiência esperado (Ex: I, II, III)" />
                        </div>
                        <div>
                            <Input label="Carga Horária Diária" type="number" {...register('workloadHoursDaily')} />
                            <FieldHint text="Horas por dia (Ex: 8)" />
                        </div>
                    </div>
                </Section>

                <Section title="Vigência">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Vigência Início</label>
                            <Input type="date" {...register('validFrom')} error={errors.validFrom?.message} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Vigência Fim</label>
                            <Input type="date" {...register('validTo')} error={errors.validTo?.message} />
                            <FieldHint text="Opcional. Se preenchido, cargo desativa automaticamente após esta data." />
                        </div>
                    </div>
                </Section>

                <Section title="Detalhes do Cargo">
                    <div className="space-y-6">
                        <div>
                            <TextArea label="Descrição" {...register('description')} rows={3} />
                            <FieldHint text="Descrição geral do papel e impacto na organização" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <TextArea label="Escopo de Atuação" {...register('scope')} rows={2} />
                            <TextArea label="Grau de Autonomia" {...register('autonomyDegree')} rows={2} />
                            <TextArea label="Tomada de Decisão" {...register('decisionMakingDegree')} rows={2} />
                            <TextArea label="Expectativas de Entrega" {...register('deliveryExpectations')} rows={2} />
                            <TextArea label="Critérios de Progressão" {...register('progressionCriteria')} rows={2} />
                            <TextArea label="Critérios de Avaliação" {...register('evaluationCriteria')} rows={2} />
                            <TextArea label="Experiência Mínima" {...register('minExperience')} rows={2} />
                        </div>
                    </div>
                </Section>

                <Section title="Competências e Requisitos">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <ListSection name="responsibilities" title="Responsabilidades Principais" placeholder="Descreva uma responsabilidade" />
                        <ListSection name="techSkills" title="Competências Técnicas" placeholder="Ex: Java, React, SQL" />
                        <ListSection name="behaviorSkills" title="Competências Comportamentais" placeholder="Ex: Liderança, Comunicação" />
                        <ListSection name="requirements" title="Requisitos Obrigatórios" placeholder="Ex: Formação Superior" />
                    </div>
                </Section>

                <div className="flex justify-end gap-2 pt-6">
                    <Button type="button" variant="secondary" onClick={() => navigate('/positions')}>Cancelar</Button>
                    <Button type="submit">Salvar</Button>
                </div>
            </form>
        </div>
    );
};
