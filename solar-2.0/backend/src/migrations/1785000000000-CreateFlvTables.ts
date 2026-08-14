import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableUnique } from 'typeorm';

export class CreateFlvTables1785000000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. flv_stores
        await queryRunner.createTable(new Table({
            name: 'flv_stores',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'code', type: 'varchar', length: '50', isUnique: true, isNullable: false },
                { name: 'name', type: 'varchar', length: '255', isNullable: false },
                { name: 'region', type: 'varchar', length: '100', isNullable: false },
                { name: 'cd', type: 'varchar', length: '100', isNullable: false },
                { name: 'manager', type: 'varchar', length: '255', isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        // 2. flv_product_categories
        await queryRunner.createTable(new Table({
            name: 'flv_product_categories',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'name', type: 'varchar', length: '100', isUnique: true, isNullable: false },
                { name: 'color', type: 'varchar', length: '50', default: "'#2c5aa0'", isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        // 3. flv_products
        await queryRunner.createTable(new Table({
            name: 'flv_products',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'name', type: 'varchar', length: '255', isNullable: false },
                { name: 'category_id', type: 'uuid', isNullable: false },
                { name: 'unit', type: 'varchar', length: '50', isNullable: false },
                { name: 'box_weight', type: 'decimal', precision: 10, scale: 2, default: 1.0, isNullable: false },
                { name: 'photo_url', type: 'text', isNullable: true },
                { name: 'min_multiple', type: 'integer', default: 1, isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey('flv_products', new TableForeignKey({
            columnNames: ['category_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_product_categories',
            onDelete: 'RESTRICT'
        }));

        // 4. flv_suppliers
        await queryRunner.createTable(new Table({
            name: 'flv_suppliers',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'name', type: 'varchar', length: '255', isNullable: false },
                { name: 'email', type: 'varchar', length: '255', isNullable: true },
                { name: 'phone', type: 'varchar', length: '50', isNullable: true },
                { name: 'cnpj', type: 'varchar', length: '20', isNullable: true },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        // 5. flv_product_suppliers
        await queryRunner.createTable(new Table({
            name: 'flv_product_suppliers',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'product_id', type: 'uuid', isNullable: false },
                { name: 'supplier_id', type: 'uuid', isNullable: false },
                { name: 'price', type: 'decimal', precision: 10, scale: 2, default: 0.0, isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey('flv_product_suppliers', new TableForeignKey({
            columnNames: ['product_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_products',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createForeignKey('flv_product_suppliers', new TableForeignKey({
            columnNames: ['supplier_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_suppliers',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createUniqueConstraint('flv_product_suppliers', new TableUnique({
            columnNames: ['product_id', 'supplier_id']
        }));

        // 6. flv_cycles
        await queryRunner.createTable(new Table({
            name: 'flv_cycles',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'order_date', type: 'timestamp', isNullable: false },
                { name: 'delivery_date', type: 'timestamp', isNullable: false },
                { name: 'status', type: 'varchar', length: '50', default: "'EM_ANDAMENTO'", isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        // 7. flv_cycle_items
        await queryRunner.createTable(new Table({
            name: 'flv_cycle_items',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'cycle_id', type: 'uuid', isNullable: false },
                { name: 'product_id', type: 'uuid', isNullable: false },
                { name: 'default_supplier_id', type: 'uuid', isNullable: true },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey('flv_cycle_items', new TableForeignKey({
            columnNames: ['cycle_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_cycles',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createForeignKey('flv_cycle_items', new TableForeignKey({
            columnNames: ['product_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_products',
            onDelete: 'RESTRICT'
        }));

        await queryRunner.createForeignKey('flv_cycle_items', new TableForeignKey({
            columnNames: ['default_supplier_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_suppliers',
            onDelete: 'SET NULL'
        }));

        await queryRunner.createUniqueConstraint('flv_cycle_items', new TableUnique({
            columnNames: ['cycle_id', 'product_id']
        }));

        // 8. flv_store_orders
        await queryRunner.createTable(new Table({
            name: 'flv_store_orders',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'cycle_id', type: 'uuid', isNullable: false },
                { name: 'store_id', type: 'uuid', isNullable: false },
                { name: 'status', type: 'varchar', length: '50', default: "'PENDENTE'", isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey('flv_store_orders', new TableForeignKey({
            columnNames: ['cycle_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_cycles',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createForeignKey('flv_store_orders', new TableForeignKey({
            columnNames: ['store_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_stores',
            onDelete: 'RESTRICT'
        }));

        await queryRunner.createUniqueConstraint('flv_store_orders', new TableUnique({
            columnNames: ['cycle_id', 'store_id']
        }));

        // 9. flv_store_order_items
        await queryRunner.createTable(new Table({
            name: 'flv_store_order_items',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'store_order_id', type: 'uuid', isNullable: false },
                { name: 'product_id', type: 'uuid', isNullable: false },
                { name: 'suggested_qty', type: 'integer', default: 0, isNullable: false },
                { name: 'ordered_qty', type: 'integer', isNullable: true },
                { name: 'status', type: 'varchar', length: '50', default: "'PENDENTE'", isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey('flv_store_order_items', new TableForeignKey({
            columnNames: ['store_order_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_store_orders',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createForeignKey('flv_store_order_items', new TableForeignKey({
            columnNames: ['product_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_products',
            onDelete: 'RESTRICT'
        }));

        await queryRunner.createUniqueConstraint('flv_store_order_items', new TableUnique({
            columnNames: ['store_order_id', 'product_id']
        }));

        // 10. flv_purchase_orders
        await queryRunner.createTable(new Table({
            name: 'flv_purchase_orders',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'cycle_id', type: 'uuid', isNullable: false },
                { name: 'supplier_id', type: 'uuid', isNullable: false },
                { name: 'code', type: 'varchar', length: '100', isUnique: true, isNullable: false },
                { name: 'token', type: 'varchar', length: '255', isUnique: true, isNullable: false },
                { name: 'status', type: 'varchar', length: '50', default: "'PENDENTE'", isNullable: false },
                { name: 'total_volume', type: 'integer', default: 0, isNullable: false },
                { name: 'generated_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey('flv_purchase_orders', new TableForeignKey({
            columnNames: ['cycle_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_cycles',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createForeignKey('flv_purchase_orders', new TableForeignKey({
            columnNames: ['supplier_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_suppliers',
            onDelete: 'RESTRICT'
        }));

        await queryRunner.createUniqueConstraint('flv_purchase_orders', new TableUnique({
            columnNames: ['cycle_id', 'supplier_id']
        }));

        // 11. flv_purchase_order_items
        await queryRunner.createTable(new Table({
            name: 'flv_purchase_order_items',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'purchase_order_id', type: 'uuid', isNullable: false },
                { name: 'product_id', type: 'uuid', isNullable: false },
                { name: 'quantity', type: 'integer', isNullable: false },
                { name: 'unit', type: 'varchar', length: '50', isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey('flv_purchase_order_items', new TableForeignKey({
            columnNames: ['purchase_order_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_purchase_orders',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createForeignKey('flv_purchase_order_items', new TableForeignKey({
            columnNames: ['product_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_products',
            onDelete: 'RESTRICT'
        }));

        await queryRunner.createUniqueConstraint('flv_purchase_order_items', new TableUnique({
            columnNames: ['purchase_order_id', 'product_id']
        }));

        // 12. flv_stock_history
        await queryRunner.createTable(new Table({
            name: 'flv_stock_history',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, isGenerated: true, generationStrategy: 'uuid' },
                { name: 'store_id', type: 'uuid', isNullable: false },
                { name: 'product_id', type: 'uuid', isNullable: false },
                { name: 'date', type: 'date', isNullable: false },
                { name: 'current_stock', type: 'integer', default: 0, isNullable: false },
                { name: 'historic_consumption', type: 'integer', default: 0, isNullable: false },
                { name: 'created_at', type: 'timestamp', default: 'now()', isNullable: false },
                { name: 'updated_at', type: 'timestamp', default: 'now()', isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey('flv_stock_history', new TableForeignKey({
            columnNames: ['store_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_stores',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createForeignKey('flv_stock_history', new TableForeignKey({
            columnNames: ['product_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'flv_products',
            onDelete: 'CASCADE'
        }));

        await queryRunner.createUniqueConstraint('flv_stock_history', new TableUnique({
            columnNames: ['store_id', 'product_id', 'date']
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop constraints/tables in reverse order
        await queryRunner.dropTable('flv_stock_history');
        await queryRunner.dropTable('flv_purchase_order_items');
        await queryRunner.dropTable('flv_purchase_orders');
        await queryRunner.dropTable('flv_store_order_items');
        await queryRunner.dropTable('flv_store_orders');
        await queryRunner.dropTable('flv_cycle_items');
        await queryRunner.dropTable('flv_cycles');
        await queryRunner.dropTable('flv_product_suppliers');
        await queryRunner.dropTable('flv_suppliers');
        await queryRunner.dropTable('flv_products');
        await queryRunner.dropTable('flv_product_categories');
        await queryRunner.dropTable('flv_stores');
    }

}
