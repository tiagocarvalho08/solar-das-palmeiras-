const bcrypt = require('bcryptjs');
const { Client } = require('pg');

async function main() {
    const hash = await bcrypt.hash('admin123', 10);
    console.log('Generated hash:', hash);

    const client = new Client({
        host: 'postgres',
        port: 5432,
        user: 'admin',
        password: 'password',
        database: 'eixo_db',
    });

    await client.connect();
    const res = await client.query(
        'UPDATE users SET password_hash = $1 WHERE username = $2',
        [hash, 'admin']
    );
    console.log('Rows updated:', res.rowCount);
    await client.end();
}

main().catch(console.error);
