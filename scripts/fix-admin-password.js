const bcrypt = require('bcryptjs');
const { Client } = require('pg');

async function main() {
    const password = process.env.ADMIN_PASSWORD || 'admin123';
    const dbName = process.env.DB_NAME || 'eixo_db';
    const dbHost = process.env.DB_HOST || 'postgres';
    const dbUser = process.env.DB_USER || 'admin';
    const dbPass = process.env.DB_PASSWORD || 'password';

    console.log(`Connecting to database: ${dbName} on ${dbHost}...`);

    const hash = await bcrypt.hash(password, 10);
    console.log('Generated hash for password.');

    const client = new Client({
        host: dbHost,
        port: 5432,
        user: dbUser,
        password: dbPass,
        database: dbName,
    });

    try {
        await client.connect();

        // Upsert admin user
        const query = `
            INSERT INTO users (
                id, 
                full_name, 
                preferred_name,
                username, 
                password_hash, 
                status, 
                password_updated_at,
                personal_email,
                primary_phone,
                email_verified,
                created_at,
                updated_at
            ) VALUES (
                '00000000-0000-0000-0000-000000000001',
                'Administrador do Sistema',
                'Admin',
                'admin',
                $1,
                'ACTIVE',
                NOW(),
                'admin@eixo.com.br',
                '0000000000',
                true,
                NOW(),
                NOW()
            ) 
            ON CONFLICT (username) 
            DO UPDATE SET 
                password_hash = EXCLUDED.password_hash,
                status = 'ACTIVE',
                email_verified = true,
                updated_at = NOW()
            RETURNING id, username;
        `;

        const res = await client.query(query, [hash]);
        console.log('Admin user created/updated:', res.rows[0]);

    } catch (err) {
        console.error('Error executing query:', err);
    } finally {
        await client.end();
    }
}

main().catch(console.error);
