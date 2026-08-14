import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddFlvSoftDelete1785000100000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn('flv_stores', new TableColumn({
            name: 'deleted_at',
            type: 'timestamp',
            isNullable: true
        }));

        await queryRunner.addColumn('flv_products', new TableColumn({
            name: 'deleted_at',
            type: 'timestamp',
            isNullable: true
        }));

        await queryRunner.addColumn('flv_suppliers', new TableColumn({
            name: 'deleted_at',
            type: 'timestamp',
            isNullable: true
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn('flv_suppliers', 'deleted_at');
        await queryRunner.dropColumn('flv_products', 'deleted_at');
        await queryRunner.dropColumn('flv_stores', 'deleted_at');
    }
}
