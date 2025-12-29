
import {
    EventSubscriber,
    EntitySubscriberInterface,
    InsertEvent,
    UpdateEvent,
    RemoveEvent,
    DataSource,
} from 'typeorm';
import { AuditEntry, AuditEntryType } from './audit-entry.entity';
import { AuditEntryField } from './audit-entry-field.entity';
import { ClsService } from 'nestjs-cls';

@EventSubscriber()
export class AuditSubscriber implements EntitySubscriberInterface {

    constructor(
        dataSource: DataSource,
        private readonly cls: ClsService,
    ) {
        dataSource.subscribers.push(this);
    }

    async afterInsert(event: InsertEvent<any>) {
        if (this.shouldIgnore(event.metadata.targetName)) return;

        const entry = this.createAuditEntry(
            event,
            'INSERT',
            AuditEntryType.DATA_CHANGE,
        );
        const savedEntry = await event.manager.save(AuditEntry, entry);

        const fields: AuditEntryField[] = [];
        if (event.entity) {
            for (const [key, value] of Object.entries(event.entity)) {
                if (this.isIgnoredField(key)) continue;

                const field = new AuditEntryField();
                field.audit_entry_id = savedEntry.id;
                field.field_name = key;
                field.old_value = null;
                field.new_value = value;
                fields.push(field);
            }
        }

        if (fields.length > 0) {
            await event.manager.save(AuditEntryField, fields);
        }
    }

    async afterUpdate(event: UpdateEvent<any>) {
        if (this.shouldIgnore(event.metadata.targetName)) return;

        if (!event.databaseEntity) return;

        const entry = this.createAuditEntry(
            event,
            'UPDATE',
            AuditEntryType.DATA_CHANGE,
        );

        const fields: AuditEntryField[] = [];

        // Iterate over ALL columns to create a full snapshot
        for (const column of event.metadata.columns) {
            const key = column.propertyName;
            if (this.isIgnoredField(key)) continue;

            // Old value is what was in the DB
            const oldValue = event.databaseEntity[key];

            // New value: Check if it was part of the update payload (event.entity)
            let newValue = oldValue;

            // Robust check for property existence
            if (event.entity && (event.entity as any)[key] !== undefined) {
                newValue = (event.entity as any)[key];
            }

            // DEBUG: Log specific field resolution for 'status' to diagnose issue
            if (key === 'status') {
                if (event.entity) {
                    console.log(`[AuditDebug] Resolving status: exists=${(event.entity as any)[key] !== undefined}, val=${(event.entity as any)[key]}, old=${oldValue}, newResolved=${newValue}`);
                } else {
                    console.log(`[AuditDebug] Resolving status: event.entity is undefined. old=${oldValue}, newResolved=${newValue}`);
                }
            }

            const field = new AuditEntryField();
            field.field_name = key;
            field.old_value = oldValue;
            field.new_value = newValue;
            fields.push(field);
        }

        if (fields.length > 0) {
            const savedEntry = await event.manager.save(AuditEntry, entry);
            fields.forEach(f => f.audit_entry_id = savedEntry.id);
            await event.manager.save(AuditEntryField, fields);
        }
    }

    async afterRemove(event: RemoveEvent<any>) {
        if (this.shouldIgnore(event.metadata.targetName)) return;

        const entry = this.createAuditEntry(
            event,
            'DELETE',
            AuditEntryType.DATA_CHANGE,
        );
        const savedEntry = await event.manager.save(AuditEntry, entry);

        if (event.databaseEntity) {
            const fields: AuditEntryField[] = [];
            for (const [key, value] of Object.entries(event.databaseEntity)) {
                if (this.isIgnoredField(key)) continue;

                const field = new AuditEntryField();
                field.audit_entry_id = savedEntry.id;
                field.field_name = key;
                field.old_value = value;
                field.new_value = null;
                fields.push(field);
            }
            if (fields.length > 0) {
                await event.manager.save(AuditEntryField, fields);
            }
        }
    }

    private shouldIgnore(entityName: string | Function): boolean {
        if (typeof entityName === 'function') entityName = (entityName as any).name;
        return ['AuditEntry', 'AuditEntryField', 'Settings', 'MenuItem'].includes(entityName as string);
    }

    private isIgnoredField(fieldName: string): boolean {
        return false;
    }

    private createAuditEntry(
        event: InsertEvent<any> | UpdateEvent<any> | RemoveEvent<any>,
        operation: string,
        type: AuditEntryType,
    ): AuditEntry {
        const entry = new AuditEntry();
        entry.entry_type = type;
        entry.operation = operation;
        entry.table_name = event.metadata.tableName;

        const pkName = event.metadata.primaryColumns[0]?.propertyName;
        if (pkName) {
            if ('entity' in event && event.entity) {
                entry.record_id = String((event.entity as any)[pkName]);
            } else if ('databaseEntity' in event && event.databaseEntity) {
                entry.record_id = String((event.databaseEntity as any)[pkName]);
            }
        }

        const user = this.cls.get('user');
        console.log(`[AuditDebug] User context:`, user);
        entry.user_id = user?.id || 'system';

        return entry;
    }
}
