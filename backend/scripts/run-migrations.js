const path = require('path');
const { AppDataSource } = require('../dist/data-source');

async function run() {
    console.log('🚀 Starting Manual Migration Script');

    try {
        console.log('📂 Initializing DataSource...');
        console.log(`__dirname: ${__dirname}`);
        console.log(`DataSource Options Types:`, {
            entities: AppDataSource.options.entities,
            migrations: AppDataSource.options.migrations
        });

        await AppDataSource.initialize();
        console.log('✅ DataSource initialized!');

        console.log('🧐 Inspecting Migrations...');
        // TypeORM carrega as migrations na propriedade migrations após inicializar (se tiver carregado os arquivos)
        // Mas no options.migrations temos os paths/classes.
        // Vamos ver o que ele carregou de fato na memória.
        console.log(`Loaded Migrations Count: ${AppDataSource.migrations.length}`);
        AppDataSource.migrations.forEach(m => console.log(` - ${m.name}`));

        if (AppDataSource.migrations.length === 0) {
            console.warn('⚠️ No migrations found! Check paths in data-source.ts');
        }

        console.log('🏃 Running Migrations...');
        const migrations = await AppDataSource.runMigrations();
        console.log(`🎉 Migrations finished! Executed: ${migrations.length}`);
        migrations.forEach(m => console.log(`   + ${m.name}`));

        await AppDataSource.destroy();
        console.log('👋 DataSource destroyed.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration Failed:', error);
        process.exit(1);
    }
}

run();
