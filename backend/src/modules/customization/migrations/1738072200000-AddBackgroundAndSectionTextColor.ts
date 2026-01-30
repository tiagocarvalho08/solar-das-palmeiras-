import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddBackgroundAndSectionTextColor1738072200000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn('settings', new TableColumn({
            name: 'backgroundColor',
            type: 'varchar',
            default: `'#1f2937'`,
            isNullable: true,
        }));

        await queryRunner.addColumn('settings', new TableColumn({
            name: 'sectionTextColor',
            type: 'varchar',
            default: `'#ffffff'`,
            isNullable: true,
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn('settings', 'sectionTextColor');
        await queryRunner.dropColumn('settings', 'backgroundColor');
    }
}
