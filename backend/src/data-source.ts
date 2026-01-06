import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';

dotenv.config();

export const AppDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'platform_db',
    entities: ['dist/**/*.entity.js'],
    migrations: ['dist/core/migrations/*.js', 'dist/modules/**/migrations/*.js', 'src/core/migrations/*.ts', 'src/modules/**/migrations/*.ts'],
    synchronize: false,
});

