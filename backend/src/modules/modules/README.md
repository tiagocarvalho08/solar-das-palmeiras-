# Módulo de Registro de Módulos (Modules)

## Objetivo
O módulo **Modules** é o coração da arquitetura modular do sistema. Ele é responsável por descobrir, registrar, versionar e gerenciar o ciclo de vida de todos os outros módulos funcionais da plataforma.

## Funcionalidades Principais
*   **Auto-Discovery**: Escaneamento automático da pasta `modules/` na inicialização para detectar arquivos `module.json`.
*   **Versionamento e Migração**: Controle de versões instaladas vs versões em disco.
*   **Documentação**: Centralização e servimento dos arquivos `README.md` de cada módulo.
*   **Menu Dinâmico**: Agregação dos itens de menu definidos por cada módulo.

## Regras de Negócio
1.  **Manifesto `module.json`**:
    *   Todo módulo deve possuir um arquivo `module.json` válido na raiz.
    *   Este arquivo define metadados imutáveis (ID, Key) e mutáveis (Nome, Descrição, Versão, Menus).
2.  **Detecção de Mudanças**:
    *   Na inicialização, o serviço compara a versão do `module.json` com a versão salva no banco (`modules` table).
    *   Se a versão em disco for maior, ou se houver mudanças em campos chave (Nome, Descrição, Readme), o registro é atualizado.
3.  **Dependências**:
    *   O sistema registra as dependências declaradas, permitindo validações futuras de integridade (ex: impedir ativação se dependência faltar).
4.  **APIs**:
    *   Gerencia o registro de endpoints (APIs) expostos por cada módulo para fins de documentação (Swagger integration) e controle de acesso.

## Como Utilizar (Desenvolvedores)

O registro é feito via arquivo `module.json`. Não é necessário chamar serviços manualmente.

### Expor uma nova API
No `module.json` do seu módulo, adicione a entrada em `apis`:

```json
"apis": [
    {
        "name": "Minha API",
        "description": "Endpoints para gestão de XPTO",
        "type": "interna",
        "contextPath": "/api/v1/xpto",
        "permission": "manageXPTO",
        "permissionDescription": "Permite acesso total a XPTO"
    }
]
```

### Documentação (Swagger)
Para que a documentação da sua API apareça corretamente no **Portal de APIs**, use os decorators do NestJS/Swagger nos seus Controllers:

```typescript
@ApiTags('XPTO')
@Controller('xpto')
export class XptoController {
    
    @Get()
    @ApiOperation({ summary: 'Listar XPTO', description: 'Retorna lista paginada.' })
    @ApiResponse({ status: 200, type: [XptoDto] })
    findAll() { ... }
}
```
