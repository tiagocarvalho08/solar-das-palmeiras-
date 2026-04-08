import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateBlogPosts1773350000000 implements MigrationInterface {
    name = 'CreateBlogPosts1773350000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "blog_posts" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "title" character varying NOT NULL, 
            "slug" character varying NOT NULL, 
            "content" text NOT NULL, 
            "summary" text, 
            "views" integer NOT NULL DEFAULT 0, 
            "is_active" boolean NOT NULL DEFAULT true, 
            "published_at" TIMESTAMP, 
            "author_id" uuid NOT NULL, 
            "deleted_at" TIMESTAMP, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "blog_posts_slug_unique" UNIQUE ("slug"),
            CONSTRAINT "PK_blog_posts_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`ALTER TABLE "blog_posts" ADD CONSTRAINT "FK_blog_posts_author" FOREIGN KEY ("author_id") REFERENCES "users_users"("id") ON DELETE CASCADE`);
        
        // Index for public search by slug
        await queryRunner.query(`CREATE INDEX "IDX_blog_posts_slug" ON "blog_posts" ("slug")`);
        // Index for performance on listing posts
        await queryRunner.query(`CREATE INDEX "IDX_blog_posts_published_at" ON "blog_posts" ("published_at")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "blog_posts" DROP CONSTRAINT "FK_blog_posts_author"`);
        await queryRunner.query(`DROP INDEX "IDX_blog_posts_published_at"`);
        await queryRunner.query(`DROP INDEX "IDX_blog_posts_slug"`);
        await queryRunner.query(`DROP TABLE "blog_posts"`);
    }
}
