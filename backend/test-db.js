const { Client } = require('pg');
async function run() {
    for (const db of ['platform_db', 'eixo_db', 'sandbox_db', 'bravo_db']) {
        const client = new Client(`postgresql://admin:password@localhost:5432/${db}`);
        try {
            await client.connect();
            const res = await client.query("SELECT setting_key, value FROM configuration_values WHERE module_key = 'ai_assessment'");
            console.log(`DB ${db}:`, res.rows);
            await client.end();
        } catch(e) {
            console.log(`DB ${db} error:`, e.message);
            await client.end();
        }
    }
}
run();
