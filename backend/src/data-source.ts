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
    entities: [__dirname + '/**/*.entity.{js,ts}'], // Use __dirname to support both src and dist
    migrations: [__dirname + '/migrations/*.{js,ts}', __dirname + '/database/migrations/*.{js,ts}', __dirname + '/core/migrations/*.{js,ts}', __dirname + '/modules/**/migrations/*.{js,ts}'],
    synchronize: false,
});

