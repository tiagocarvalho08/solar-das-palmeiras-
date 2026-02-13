import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config();

const migrationsDir = path.join(__dirname, 'migrations');
const databaseMigrationsDir = path.join(__dirname, 'database/migrations');
const coreMigrationsDir = path.join(__dirname, 'core/migrations');
const modulesMigrationsDir = path.join(__dirname, 'modules/**/migrations');

console.log('DATA SOURCE DEBUG:');
console.log('__dirname:', __dirname);
console.log('Looking for migrations in:');
console.log(`- ${migrationsDir}/*.{js,ts}`);
console.log(`- ${databaseMigrationsDir}/*.{js,ts}`);
console.log(`- ${coreMigrationsDir}/*.{js,ts}`);
console.log(`- ${modulesMigrationsDir}/*.{js,ts}`);

export const AppDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'platform_db',
    entities: [path.join(__dirname, '/**/*.entity.{js,ts}')],
    migrations: [
        path.join(migrationsDir, '*.{js,ts}'),
        path.join(databaseMigrationsDir, '*.{js,ts}'),
        path.join(coreMigrationsDir, '*.{js,ts}'),
        path.join(modulesMigrationsDir, '*.{js,ts}'),
    ],
    synchronize: false,
    logging: true,
});

