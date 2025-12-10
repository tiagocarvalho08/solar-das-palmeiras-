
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

@EventSubscriber()
export class AuditSubscriber implements EntitySubscriberInterface {
    constructor(dataSource: DataSource) {
        dataSource.subscribers.push(this);
    }

    listenTo() {
        return 'everything';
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
        console.log('AuditSubscriber: afterUpdate', event.metadata.targetName);
        if (this.shouldIgnore(event.metadata.targetName)) return;

        // Debug info
        console.log('AuditSubscriber: databaseEntity exists?', !!event.databaseEntity);
        console.log('AuditSubscriber: updatedColumns length', event.updatedColumns.length);

        if (!event.databaseEntity) return;

        const entry = this.createAuditEntry(
            event,
            'UPDATE',
            AuditEntryType.DATA_CHANGE,
        );

        const fields: AuditEntryField[] = [];

        for (const column of event.updatedColumns) {
            const key = column.propertyName;
            if (this.isIgnoredField(key)) continue;

            const oldValue = event.databaseEntity[key];
            const newValue = event.entity ? event.entity[key] : undefined;

            if (newValue !== undefined && oldValue !== newValue) {
                const field = new AuditEntryField();
                field.field_name = key;
                field.old_value = oldValue;
                field.new_value = newValue;
                fields.push(field);
            }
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

        entry.user_id = 'system';

        return entry;
    }
}
