import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../../../core/ui/Modal';
import { DataTable } from '../../../../core/ui/DataTable';
import type { ColumnDef } from '../../../../core/ui/DataTable';
import { Button } from '../../../../core/ui/Button';
import { driveApi } from '../../api/driveApi';
import type { DriveFileVersion } from '../../api/driveApi';
import { Eye, Download, Calendar, Layers } from 'lucide-react';
import { formatDate } from '../../../../core/utils/date';
import { Badge } from '../../../../core/ui/Badge';

interface VersionHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    fileId: string;
    fileName: string;
    isPurged?: boolean;
    onPreview: (version: DriveFileVersion) => void;
    onDownload: (version: DriveFileVersion) => void;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({
    isOpen,
    onClose,
    fileId,
    fileName,
    isPurged = false,
    onPreview,
    onDownload
}) => {
    const { t } = useTranslation(['drive', 'common']);
    const [versions, setVersions] = useState<DriveFileVersion[]>([]);
    const [loading, setLoading] = useState(false);

    const loadVersions = async () => {
        setLoading(true);
        try {
            const data = await driveApi.getVersions(fileId);
            setVersions(data);
        } catch (error) {
            console.error('Failed to load versions', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && fileId) {
            loadVersions();
        }
    }, [isOpen, fileId]);

    const columns: ColumnDef<DriveFileVersion>[] = [
        {
            header: t('drive:table.version'),
            cell: (v: DriveFileVersion) => (
                <div className="flex items-center gap-2">
                    <Layers size={16} className="text-gray-400" />
                    <span className="font-semibold text-blue-600">v{v.version_number}</span>
                    {v.version_number === Math.max(...versions.map(x => x.version_number)) && (
                        <Badge variant="success">Atual</Badge>
                    )}
                </div>
            )
        },
        {
            header: 'Usuário',
            cell: (v: DriveFileVersion) => (
                <span className="text-gray-700 text-sm font-medium">
                    {v.user?.fullName || '-'}
                </span>
            )
        },
        {
            header: t('drive:table.description'),
            cell: (v: DriveFileVersion) => <span className="text-gray-600 line-clamp-1">{v.description || '-'}</span>
        },
        {
            header: t('drive:table.last_module'),
            accessorKey: 'adding_module'
        },
        {
            header: t('drive:table.created_at'),
            cell: (v: DriveFileVersion) => (
                <div className="flex items-center gap-1 text-xs text-gray-500">
                    <Calendar size={12} />
                    {formatDate(v.created_at, true)}
                </div>
            )
        },
        {
            header: t('drive:table.actions'),
            className: 'text-right',
            stickyRight: true,
            cell: (v: DriveFileVersion) => (
                <div className="flex justify-end gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        disabled={isPurged}
                        onClick={() => onPreview(v)}
                        title={isPurged ? 'Arquivo purgado' : t('drive:actions.view')}
                    >
                        <Eye size={16} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        disabled={isPurged}
                        onClick={() => onDownload(v)}
                        title={isPurged ? 'Arquivo purgado' : t('drive:actions.download')}
                    >
                        <Download size={16} />
                    </Button>
                </div>
            )
        }
    ];

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`${t('drive:modals.historyTitle')} - ${fileName}`}
            size="lg"
        >
            <DataTable
                data={versions}
                columns={columns}
                keyExtractor={(v: DriveFileVersion) => v.id}
                loading={loading}
            />
        </Modal>
    );
};
