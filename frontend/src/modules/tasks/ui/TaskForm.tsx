
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { tasksApi } from '../api/tasksApi';
import type { CreateTaskDto } from '../api/tasksApi';

import { Button, Input, Select } from '../../../core/ui';
import { useUI } from '../../../core/contexts/UIContext';

export const TaskForm: React.FC = () => {
    const navigate = useNavigate();
    const { alert } = useUI();
    const { id } = useParams<{ id: string }>();
    const isEdit = !!id;

    const [formData, setFormData] = useState<CreateTaskDto>({
        title: '',
        description: '',
        status: 'OPEN',
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isEdit && id) {
            loadTask(id);
        }
    }, [id, isEdit]);

    const loadTask = async (taskId: string) => {
        try {
            setLoading(true);
            const task = await tasksApi.findOne(taskId);
            setFormData({
                title: task.title,
                description: task.description,
                status: task.status,
            });
        } catch (error) {
            console.error('Failed to load task', error);
            await alert({ title: 'Error', message: 'Failed to load task details' });
            navigate('/tasks');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setLoading(true);
            if (isEdit && id) {
                await tasksApi.update(id, formData);
            } else {
                await tasksApi.create(formData);
            }
            navigate('/tasks');
        } catch (error) {
            console.error('Failed to save task', error);
            await alert({ title: 'Error', message: 'Failed to save task' });
        } finally {
            setLoading(false);
        }
    };

    const statusOptions = [
        { value: 'OPEN', label: 'Open' },
        { value: 'IN_PROGRESS', label: 'In Progress' },
        { value: 'DONE', label: 'Done' },
    ];

    if (loading && isEdit) {
        return <div>Loading...</div>;
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    onClick={() => navigate('/tasks')}
                    className="p-2 -ml-2 text-gray-600"
                    style={{ width: 'auto', padding: '0.5rem' }}
                >
                    <ArrowLeft size={24} />
                </Button>
                <h1 className="text-2xl font-bold text-gray-800">
                    {isEdit ? 'Edit Task' : 'New Task'}
                </h1>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <Input
                        label="Title"
                        required
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="Review monthly report"
                    />

                    <Input
                        label="Description"
                        required
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Check all metrics and KPIs..."
                    // Note: Input component is strictly input, might want TextArea later, but for now input is fine or we can extend Input to support "as='textarea'"
                    />

                    <Select
                        label="Status"
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as 'OPEN' | 'IN_PROGRESS' | 'DONE' })}
                        options={statusOptions}
                    />

                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => navigate('/tasks')}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading}
                            icon={<Save size={18} />}
                        >
                            {loading ? 'Saving...' : 'Save Task'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

