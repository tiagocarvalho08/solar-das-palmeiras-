import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddBackgroundAndSectionTextColor1767800300000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        if (!(await queryRunner.hasColumn('settings', 'backgroundColor'))) {
            await queryRunner.addColumn('settings', new TableColumn({
                name: 'backgroundColor',
                type: 'varchar',
                default: `'#1f2937'`,
                isNullable: true,
            }));
        }

        if (!(await queryRunner.hasColumn('settings', 'sectionTextColor'))) {
            await queryRunner.addColumn('settings', new TableColumn({
                name: 'sectionTextColor',
                type: 'varchar',
                default: `'#ffffff'`,
                isNullable: true,
            }));
        }

        if (!(await queryRunner.hasColumn('settings', 'sectionHeaderColor'))) {
            await queryRunner.addColumn('settings', new TableColumn({
                name: 'sectionHeaderColor',
                type: 'varchar',
                default: `'#2563eb'`,
                isNullable: true,
            }));
        }

        if (!(await queryRunner.hasColumn('settings', 'allowedApiTestEnvironments'))) {
            await queryRunner.addColumn('settings', new TableColumn({
                name: 'allowedApiTestEnvironments',
                type: 'text',
                isNullable: true,
            }));
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn('settings', 'allowedApiTestEnvironments');
        await queryRunner.dropColumn('settings', 'sectionHeaderColor');
        await queryRunner.dropColumn('settings', 'sectionTextColor');
        await queryRunner.dropColumn('settings', 'backgroundColor');
    }
}
