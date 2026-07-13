const { Client } = require('pg');

const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'platform_db',
    port: 5432,
});

async function run() {
    console.log('--- DIAGNÓSTICO FLV BANCO DE DADOS ---');
    try {
        await client.connect();
        console.log('Conectado ao banco de dados com sucesso.');

        // 1. Verificar ciclos
        const cyclesRes = await client.query('SELECT id, order_date, delivery_date, status FROM flv_cycles ORDER BY order_date DESC');
        console.log('\n--- CICLOS ENCONTRADOS ---');
        console.table(cyclesRes.rows);

        // 2. Verificar a quantidade de produtos na base
        const productsCount = await client.query('SELECT COUNT(*) FROM flv_products');
        console.log('\n--- QUANTIDADE DE PRODUTOS CADASTRADOS EM flv_products ---');
        console.log('Total de produtos:', productsCount.rows[0].count);

        // Listar alguns produtos
        const productsList = await client.query('SELECT id, name, category_id, unit FROM flv_products LIMIT 5');
        console.log('\n--- AMOSTRA DE PRODUTOS ---');
        console.table(productsList.rows);

        // 3. Verificar a loja LUZIANIA 2
        const storeId = '5af3f70e-aae1-4901-a53a-064c9dae09a2'; // LUZIANIA 2
        const storeRes = await client.query('SELECT id, code, name FROM flv_stores WHERE id = $1', [storeId]);
        console.log('\n--- DADOS DA LOJA LUZIANIA 2 ---');
        console.table(storeRes.rows);

        // 4. Verificar se a ordem dela existe para o ciclo ativo
        const activeCycleId = 'f698b6fb-7a2e-4354-b9da-903b64ee7ca6';
        const orderRes = await client.query(
            'SELECT id, cycle_id, store_id, status FROM flv_store_orders WHERE cycle_id = $1 AND store_id = $2',
            [activeCycleId, storeId]
        );
        console.log('\n--- ORDEM DA LOJA LUZIANIA 2 NO CICLO ATIVO ---');
        console.table(orderRes.rows);

        if (orderRes.rows.length > 0) {
            const orderId = orderRes.rows[0].id;
            // Verificar os itens vinculados a essa ordem
            const itemsRes = await client.query(
                'SELECT id, product_id, suggested_qty, ordered_qty, status FROM flv_store_order_items WHERE store_order_id = $1',
                [orderId]
            );
            console.log('\n--- ITENS DO PEDIDO DA LOJA LUZIANIA 2 (Total: ' + itemsRes.rows.length + ') ---');
            console.table(itemsRes.rows.slice(0, 10)); // primeiras 10 linhas
        }



        // 3. Verificar ordens de loja
        const ordersRes = await client.query(
            'SELECT id, cycle_id, store_id, status FROM flv_store_orders WHERE store_id = $1',
            [storeId]
        );
        console.log('\n--- PEDIDOS DA LOJA ENCONTRADOS ---');
        console.table(ordersRes.rows);

        // 4. Verificar se existe algum pedido associado a um ciclo ativo
        if (cyclesRes.rows.length > 0) {
            const activeCycle = cyclesRes.rows[0]; // Último ciclo
            const orderForActiveCycle = await client.query(
                'SELECT id, status FROM flv_store_orders WHERE cycle_id = $1 AND store_id = $2',
                [activeCycle.id, storeId]
            );
            console.log('\n--- PEDIDO DA LOJA PARA O CICLO MAIS RECENTE (' + activeCycle.id + ') ---');
            console.table(orderForActiveCycle.rows);
        }

    } catch (err) {
        console.error('Erro durante diagnóstico:', err);
    } finally {
        await client.end();
    }
}

run();
