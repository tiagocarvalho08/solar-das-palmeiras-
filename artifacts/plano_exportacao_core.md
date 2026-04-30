# Plano de Exportação para o CORE

**Branch Origem:** `sandbox` (remota)
**Branch Base:** `client-bravo` (remota)
**Branch Destino:** `b-client-bravo-26042915h40-export-CORE` (local)
**Data da Análise:** 2026-04-29

## 1. Alterações Identificadas em `client-bravo` (Excluindo `client/*`)

A análise do diff entre `origin/sandbox` e `origin/client-bravo` revelou as seguintes modificações relevantes fora do escopo do cliente:

### 1.1. Módulo de Usuários (`users`)
* **Backend:**
  - Adição de campos extras na entidade `User` (`gender`, `shirtSize`, `maritalStatus`).
  - Criação da entidade `UserDependent` para gestão de dependentes (filhos).
  - Atualização dos DTOs e serviços para suportar os novos campos.
* **Frontend:**
  - Atualização do componente `UserForm.tsx` com a nova aba **"Dados Adicionais"** contendo os campos acima e a gestão de dependentes.

### 1.2. Módulo de Endereço (`address`)
* **Backend:**
  - Implementação de fallback robusto no `AddressMasterService` para criação de registros de endereço quando a API externa falha, utilizando os dados fornecidos pelo usuário.

### 1.3. Módulo de E-mail (`email`)
* **Status no DESTINO:** O `email.service.ts` na branch `sandbox` (e no DESTINO) **já possui** as implementações modernas:
  - Auditoria de CRUD de templates, cabeçalhos e rodapés (`CREATE_EMAIL_TEMPLATE`, etc.).
  - Método `wrapHtml` para layout responsivo.
  - Método `generatePlainText` para conversão de HTML em texto puro.
  - Sistema de Throttling e Background Jobs.
* **Ação:** **Preservar** a versão do `email.service.ts` da `sandbox`. Não aplicar o retrocesso identificado na branch `client-bravo`.

### 1.4. Módulos Removidos (Divergência)
* A branch `client-bravo` não contém os módulos `blog` e `dumont`. **Essas deleções NÃO serão levadas para o CORE.**


## 2. Análise dos Cabeçalhos de Governança

* **Status Atual:** Os arquivos da branch `sandbox` (Origem) possuem o cabeçalho de governança: `/** Última modificação: 2026-04-22 14:43 */`.
* **Divergência:** Os arquivos da branch `client-bravo` não possuem esse cabeçalho.
* **Ação Necessária:** Ao migrar as melhorias para a branch DESTINO, os cabeçalhos dos arquivos CORE modificados serão atualizados para a data e hora atual (`2026-04-29 15:40`), cumprindo a regra de governança.

## 3. Plano de Execução

1. **Preservar a Base CORE:** Manter todos os módulos ativos em `sandbox` (`blog`, `dumont`, `email`, etc.).
2. **Aplicar Melhorias (`cherry-pick` ou merge manual):**
   - Aplicar alterações do módulo `users` (entidades, DTOs, Migrations).
   - Aplicar alterações do módulo `address` (`AddressMasterService` e `Controller`).
   - Aplicar alterações na UI do `UserForm.tsx`.
3. **Validar Módulo de E-mail:** Garantir que as funções de `wrapHtml`, `generatePlainText` e Auditoria continuam operacionais no `email.service.ts`.
4. **Validar e Commitar:** Testar as alterações e commitar na branch `b-client-bravo-26042915h40-export-CORE`.

