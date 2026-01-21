import { DataTable } from "../../../core/ui/DataTable";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Button } from "../../../core/ui/Button";
import { emailApi } from "../api/emailApi";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { Modal } from "../../../core/ui/Modal";
import { Input } from "../../../core/ui/Input";
import type { PaginationParams } from "../../../core/types/pagination";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";

export function Blocklist() {
    const { t } = useTranslation('email');
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [params, setParams] = useState<PaginationParams>({ page: 1, limit: 10 });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [reason, setReason] = useState('');

    const [confirmUnblockId, setConfirmUnblockId] = useState<string | null>(null);

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await emailApi.getBlocklist(params);
            setData(res.data);
            setTotal(res.meta.total);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [params]);

    const handleBlock = async () => {
        try {
            await emailApi.blockEmail({ email: newEmail, reason });
            toast.success('Email blocked');
            setIsModalOpen(false);
            setNewEmail('');
            setReason('');
            loadData();
        } catch (error) {
            toast.error('Failed to block email');
        }
    };

    const confirmUnblock = async () => {
        if (!confirmUnblockId) return;
        try {
            await emailApi.unblockEmail(confirmUnblockId);
            toast.success('Email unblocked');
            loadData();
        } catch (error) {
            toast.error('Failed to unblock');
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('blocklist.title', { defaultValue: 'Blocked Emails' })}
                action={<Button onClick={() => setIsModalOpen(true)}>Block Email</Button>}
            />

            <DataTable
                data={data}
                loading={loading}
                keyExtractor={(item) => item.id}
                columns={[
                    { header: 'Email', accessorKey: 'email' },
                    { header: 'Reason', accessorKey: 'reason' },
                    { header: 'Date', accessorKey: 'createdAt', cell: (item) => new Date(item.createdAt).toLocaleString() },
                    {
                        header: '',
                        accessorKey: 'id',
                        cell: (item) => (
                            <Button variant="ghost" size="sm" onClick={() => setConfirmUnblockId(item.id)}>Unblock</Button>
                        )
                    }
                ]}
                pagination={{
                    page: params.page || 1,
                    limit: params.limit || 10,
                    total,
                    onNext: () => setParams((prev: PaginationParams) => ({ ...prev, page: (prev.page || 1) + 1 })),
                    onPrev: () => setParams((prev: PaginationParams) => ({ ...prev, page: Math.max((prev.page || 1) - 1, 1) })),
                }}
            />

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Block Email"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleBlock}>Block</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <Input label="Email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
                    <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
                </div>
            </Modal>

            <ConfirmDialog
                isOpen={!!confirmUnblockId}
                title={t('blocklist.unblockTitle')}
                description={t('blocklist.unblockMessage')}
                onConfirm={confirmUnblock}
                onCancel={() => setConfirmUnblockId(null)}
            />
        </div>
    );
}
