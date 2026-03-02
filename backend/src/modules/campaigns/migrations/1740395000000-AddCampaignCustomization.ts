import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddCampaignCustomization1740395000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumns("campaigns_campaigns", [
            new TableColumn({
                name: "logo_file_id",
                type: "uuid",
                isNullable: true,
            }),
            new TableColumn({
                name: "color1",
                type: "varchar",
                length: "9",
                isNullable: true,
                comment: "Cor principal (hex, ex: #0066CC)",
            }),
            new TableColumn({
                name: "color2",
                type: "varchar",
                length: "9",
                isNullable: true,
                comment: "Cor secundária (hex, ex: #E63946)",
            }),
            new TableColumn({
                name: "color3",
                type: "varchar",
                length: "9",
                isNullable: true,
                comment: "Cor terciária (hex, ex: #FFFFFF)",
            }),
        ]);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("campaigns_campaigns", "color3");
        await queryRunner.dropColumn("campaigns_campaigns", "color2");
        await queryRunner.dropColumn("campaigns_campaigns", "color1");
        await queryRunner.dropColumn("campaigns_campaigns", "logo_file_id");
    }
}
