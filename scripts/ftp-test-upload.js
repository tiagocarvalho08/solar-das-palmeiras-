/**
 * Script de Teste para Upload SFTP
 * Conecta via protocolo SFTP e envia um arquivo para o container com logs detalhados.
 */
const path = require('path');
const Client = require(path.join(__dirname, '../backend/node_modules/ssh2-sftp-client'));
const fs = require('fs');
const dotenv = require(path.join(__dirname, '../backend/node_modules/dotenv'));

// Carrega o .env da raiz
dotenv.config({ path: path.join(__dirname, '../.env') });

async function uploadFile() {
  const sftp = new Client();
  
  // Configurações
  const config = {
    host: process.env.SFTP_HOST || '3.133.83.57',
    port: parseInt(process.env.SFTP_PORT_EXTERNAL) || 2222, 
    username: process.env.SFTP_USER || 'client_user',
    password: process.env.SFTP_PASS || 'password',
    retries: 2,
    retry_factor: 2,
    retry_minTimeout: 2000
  };

  const localPath = 'C:\\Users\\uliss\\Downloads\\teste.csv';
  const remotePath = `upload/teste_${new Date().toISOString().replace(/[:.]/g, '-')}.csv`;

  console.log('--------------------------------------------------');
  console.log('🚀 INICIANDO PROCESSO DE UPLOAD SFTP');
  console.log('--------------------------------------------------');
  console.log(`📍 Arquivo Local:  ${localPath}`);
  console.log(`📍 Destino Remoto: ${remotePath}`);
  console.log(`🔌 Conectando em:  ${config.host}:${config.port} (Usuário: ${config.username})`);

  try {
    // 1. Verificar arquivo local
    if (!fs.existsSync(localPath)) {
      console.error(`❌ ERRO: O arquivo '${localPath}' não existe!`);
      console.log('Crie o arquivo e tente novamente.');
      process.exit(1);
    }
    console.log('✅ Arquivo local encontrado.');

    // 2. Conectar
    console.log('⏳ Estabelecendo conexão segura...');
    await sftp.connect(config);
    console.log('✅ CONECTADO COM SUCESSO!');

    // 3. Enviar arquivo
    console.log(`📤 Enviando arquivo (isso pode demorar dependendo do tamanho)...`);
    
    // Usamos um evento de progresso se disponível, ou apenas aguardamos
    await sftp.put(localPath, remotePath);
    
    console.log('✅ UPLOAD CONCLUÍDO COM SUCESSO!');
    console.log(`🎉 O arquivo já está disponível no servidor.`);

    // 4. Listar diretório para conferência
    console.log('📂 Verificando conteúdo da pasta /upload:');
    const list = await sftp.list('/upload');
    if (list.length === 0) {
      console.log('   (Pasta vazia)');
    } else {
      list.slice(-5).forEach(file => {
        const isCurrent = remotePath.endsWith(file.name);
        console.log(`   ${isCurrent ? '⭐' : ' -'} ${file.name} (${(file.size / 1024).toFixed(2)} KB)`);
      });
    }

  } catch (err) {
    console.log('--------------------------------------------------');
    console.error('❌ ERRO DURANTE O PROCESSO:');
    console.error(`👉 Mensagem: ${err.message}`);
    if (err.code === 'ECONNREFUSED') {
      console.error('👉 Dica: Verifique se os containers do Docker estão rodando (docker-compose up).');
    }
    console.log('--------------------------------------------------');
  } finally {
    console.log('🔒 Encerrando conexão...');
    await sftp.end();
    console.log('🏁 Processo finalizado.');
    console.log('--------------------------------------------------');
  }
}

uploadFile();
