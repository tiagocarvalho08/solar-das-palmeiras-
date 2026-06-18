# Módulo de Importação SFTP (sftp-import)

Módulo responsável por monitorar de forma agendada (cron) um diretório remoto em um servidor SFTP, ler arquivos de importação de participantes/campanhas de clientes, registrá-los e processá-los de forma assíncrona.

## ⚙️ Arquitetura e Estrutura Física

O servidor SFTP roda em um container Docker chamado `eixo_sftp` exposto na porta **2222** do host físico (tanto localmente quanto na AWS).
Os usuários válidos e suas respectivas pastas graváveis são definidos no arquivo de configuração `infra/docker/sftp/users.conf`.

---

## 👥 Criando um Novo Usuário SFTP (Para Parceiros Externos)

Sempre que um novo parceiro precisar enviar arquivos para a plataforma, você deve criar um usuário SFTP exclusivo para ele. Isso isola as pastas de arquivos e previne concorrência ou roubo de arquivos entre ambientes (Sandbox vs Produção).

### 1. Provisionar o usuário via CLI
Execute o script de automação do PowerShell a partir da raiz do projeto para criar o usuário e reiniciar o contêiner na AWS/Local:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/add-sftp-user.ps1 -Username "nome_do_parceiro" -Password "senha_forte_do_parceiro"
```
*Selecione o ambiente desejado no menu (1 para Local, 2 para AWS ou 3 para Ambos).*

### 2. Configurar o Backend para Ler o Usuário
O backend do sistema só processará os arquivos da pasta do usuário que estiver configurado no painel do respectivo ambiente:
1. Acesse o painel do sistema no navegador (Ex: `admin.sejabravo.com.br/configuration/sftp-import` ou na Sandbox).
2. Ajuste os campos:
   - **Usuário de Conexão:** `nome_do_parceiro`
   - **Senha:** `senha_forte_do_parceiro`
   - **Diretório Remoto (Scanner):** `upload`
   - **Diretório de Processados:** `processed`
3. Clique em **Salvar Alterações**.

---

## 🚀 Como Executar Testes Locais/AWS

Temos scripts utilitários na pasta `scripts/` para facilitar o teste de fluxo:

1. **Garantir Arquivo de Teste:** Certifique-se de que possui um arquivo em `C:\Users\uliss\Downloads\teste.csv`.
2. **Executar Script de Teste:**
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/enviar-ftp-teste.ps1
   ```
   *Este script lê as configurações de acesso SSH em `config-ssh.ps1`, cria um túnel temporário seguro com o IP da AWS e faz o upload direto do arquivo.*
3. **Forçar Sincronização:** Vá na tela do painel (`/sftp-import`) e clique no botão **"Sincronizar Agora"** para forçar a verificação manual ou aguarde 1 minuto para o cron processar.
