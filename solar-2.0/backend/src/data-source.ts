import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config();

const migrationsGlob = path.join(__dirname, '/**/migrations/*.{js,ts}').replace(/\\/g, '/');

export const AppDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'platform_db',
    entities: [path.join(__dirname, '/**/*.entity.{js,ts}')],
    migrations: [
        migrationsGlob
    ],
    synchronize: false,
    logging: true,
});
