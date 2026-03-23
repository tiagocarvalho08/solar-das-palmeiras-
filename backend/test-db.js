const { Client } = require('pg');
const client = new Client({
    host: process.env.DB_HOST || 'eixo_postgres',
    user: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'eixo_db',
    port: 5432,
});
console.log('Attempting to connect to:', {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    database: process.env.DB_NAME
});
client.connect()
    .then(() => {
        console.log('Connected');
        return client.query('SELECT version()');
    })
    .then(res => {
        console.log('Version:', res.rows[0]);
        return client.query('SELECT * FROM current_schema()');
    })
    .then(res => {
        console.log('Schema:', res.rows[0]);
        return client.query('SELECT * FROM migrations LIMIT 1');
    })
    .then(res => {
        console.log('Migrations table access successful');
        process.exit(0);
    })
    .catch(err => {
        console.error('Error:', err);
        process.exit(1);
    });
