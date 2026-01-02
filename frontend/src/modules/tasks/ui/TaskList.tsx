
import React, { useEffect, useState } from 'react';
import { Plus, Search, Filter, Edit, Trash2 } from 'lucide-react';
import { tasksApi } from '../api/tasksApi';
import type { Task } from '../api/tasksApi';

import { useNavigate } from 'react-router-dom';

import { Button, Input, PageHeader, Card } from '../../../core/ui';
import { useUI } from '../../../core/contexts/UIContext';

export const TaskList: React.FC = () => {
    const navigate = useNavigate();
    const { confirm } = useUI();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');

    useEffect(() => {
        loadTasks();
    }, []);

    const loadTasks = async () => {
        try {
            const data = await tasksApi.findAll();
            setTasks(data);
        } catch (error) {
            console.error('Failed to load tasks', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        const confirmed = await confirm({
            title: 'Delete Task',
            description: 'Are you sure you want to delete this task?',
            confirmLabel: 'Delete',
            variant: 'danger'
        });

        if (confirmed) {
            await tasksApi.delete(id);
            loadTasks();
        }
    };

    const filteredTasks = tasks.filter(task =>
        task.title.toLowerCase().includes(filter.toLowerCase()) ||
        task.description.toLowerCase().includes(filter.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <PageHeader
                title="Tasks"
                subtitle="Manage your team tasks"
                action={
                    <Button
                        onClick={() => navigate('new')}
                        icon={<Plus size={20} />}
                    >
                        New Task
                    </Button>
                }
            />

            <Card className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <Input
                        placeholder="Search tasks..."
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <Button variant="ghost" icon={<Filter size={20} />}>
                    Filter
                </Button>
            </Card>

            {loading ? (
                <div className="text-center py-10 text-gray-500">Loading tasks...</div>
            ) : (
                <Card padding="none" className="overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Title</th>
                                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredTasks.map((task) => (
                                <tr key={task.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-gray-900" style={{ color: 'var(--text-main)' }}>{task.title}</div>
                                        <div className="text-sm text-gray-500 truncate max-w-xs">{task.description}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                                            ${task.status === 'DONE' ? 'bg-green-100 text-green-800' :
                                                task.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                                                    'bg-gray-100 text-gray-800'
                                            } `}>
                                            {task.status.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500">
                                        {new Date().toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 text-right space-x-2">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-2"
                                            onClick={() => navigate(`${task.id}`)}
                                            style={{ padding: '0.5rem', width: 'auto', display: 'inline-flex' }}
                                        >
                                            <Edit size={18} />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-600 hover:text-red-700 hover:bg-red-50 p-2"
                                            onClick={() => handleDelete(task.id)}
                                            style={{ padding: '0.5rem', width: 'auto', display: 'inline-flex' }}
                                        >
                                            <Trash2 size={18} />
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredTasks.length === 0 && (
                        <div className="text-center py-10 text-gray-500">No tasks found</div>
                    )}
                </Card>
            )}
        </div>
    );
};

