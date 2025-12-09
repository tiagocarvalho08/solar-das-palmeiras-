import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit2, CheckCircle, Circle, Clock } from 'lucide-react';
import { tasksApi } from '../api/tasksApi';
import type { Task } from '../api/tasksApi';
import { useNavigate } from 'react-router-dom';

export const TaskList: React.FC = () => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        loadTasks();
    }, []);

    const loadTasks = async () => {
        try {
            const data = await tasksApi.findAll();
            setTasks(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Are you sure?')) {
            await tasksApi.delete(id);
            loadTasks();
        }
    };

    const getStatusIcon = (status: Task['status']) => {
        switch (status) {
            case 'DONE': return <CheckCircle className="text-green-500" size={20} />;
            case 'IN_PROGRESS': return <Clock className="text-blue-500" size={20} />;
            default: return <Circle className="text-gray-400" size={20} />;
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading tasks...</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-800">Tasks</h1>
                <button
                    onClick={() => navigate('new')}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    <Plus size={20} />
                    <span>New Task</span>
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                {tasks.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">No tasks found. Create one to get started.</div>
                ) : (
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">Status</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Title</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Description</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {tasks.map((task) => (
                                <tr key={task.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        {getStatusIcon(task.status)}
                                    </td>
                                    <td className="px-6 py-4 font-medium text-gray-900">{task.title}</td>
                                    <td className="px-6 py-4 text-gray-500 hidden md:table-cell truncate max-w-xs">{task.description}</td>
                                    <td className="px-6 py-4 text-right space-x-2">
                                        <button
                                            onClick={() => navigate(`${task.id}/edit`)}
                                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                        >
                                            <Edit2 size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(task.id)}
                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};
