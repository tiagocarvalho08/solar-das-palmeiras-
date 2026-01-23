# Módulo Drive 📁

O módulo **Drive** é responsável pela gestão centralizada de arquivos na plataforma, oferecendo uma solução robusta para armazenamento, versionamento e controle de ciclo de vida.

## ✨ Funcionalidades

- **Gestão de Arquivos**: Upload, download e exclusão lógica de arquivos.
- **Versionamento Automático**: Cada novo upload para um arquivo existente gera uma nova versão, preservando o histórico completo.
- **Controle de Acesso**: Suporte a arquivos Públicos (visíveis para todos) e Restritos (apenas admin ou permissão específica).
- **Ciclo de Vida (Lifecycle)**:
    - **Lixeira**: Arquivos excluídos são movidos para a lixeira (`deleted_at`) e podem ser restaurados.
    - **Limpeza de Storage**: Ferramenta para identificar arquivos inativos (`last_accessed_at`) e liberar espaço.
    - **Purga Física**: Remoção definitiva do conteúdo do disco (`is_purged: true`), mantendo apenas o registro histórico e metadados.
- **Auditoria**: Registro automático de eventos de criação, atualização e exclusão no módulo de Audit.

## 🗄️ Esquema de Dados (DriveFile)

| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | UUID | Identificador único do arquivo. |
| `active` | boolean | Indica se o arquivo está na listagem principal (`true`) ou na lixeira (`false`). |
| `deleted_at` | timestamp | Timestamp do momento em que o arquivo foi movido para a lixeira. |
| `last_accessed_at`| timestamp | Registra o momento do último download ou visualização. |
| `is_purged` | boolean | Se `true`, o conteúdo físico foi removido do storage para liberar espaço. |
| `last_version_id` | UUID | Atalho para a versão mais recente do arquivo. |

## 🚀 Como Utilizar

### Upload Inicial
O upload requer um `multipart/form-data` contendo o arquivo e os metadados (nome, descrição, módulo de origem, tipo de acesso).

### Nova Versão
Ao subir um arquivo para `/api/v1/drive/:id/upload`, o sistema incrementa automaticamente o `current_version` e vincula a nova versão como a principal.

### Purga e Manutenção
Arquivos inativos por mais de X dias são listados na ferramenta de **Limpeza de Storage**. A purga física remove o arquivo do diretório configurado em `STORAGE_PATH`, mas mantém o registro no banco para integridade auditável.

## 📂 Estrutura no Storage
Os arquivos são salvos seguindo o padrão:
`STORAGE_PATH / {file_id} / {version_number} / {filename}`
