# Guia de Integração Mobile — Módulo Nutep

Este documento descreve detalhadamente o contrato de API e os requisitos de integração entre o aplicativo mobile Nutep e o backend da plataforma para a funcionalidade de extração estruturada de laudos laboratoriais por IA (GPT OCR).

---

# Visão Geral

O módulo **Nutep** fornece um endpoint inteligente baseado no modelo de visão da OpenAI (`gpt-4o-mini` por padrão) para processar **fotos e PDFs** de laudos de exames laboratoriais e convertê-los em uma tabela estruturada de exames bioquímicos (como Fósforo, Potássio, Magnésio, Creatinina, etc.), associando seus respectivos resultados, datas de coleta e intervalos de referência de normalidade.

A partir da **v1.1.0**, o endpoint aceita nativamente arquivos PDF além de imagens, processando-os diretamente via OpenAI Vision API sem necessidade de conversão intermediária.

---

# Endpoints

## Extração de Exames Bioquímicos via GPT OCR

- **Método**: `POST`
- **Rota**: `/api/v1/nutep/exames/extract`
- **Descrição**: Processa fotos e/ou PDFs de laudos de exames laboratoriais evolutivos e extrai seus dados bioquímicos estruturados. Suporta o envio dos documentos via dados binários (Multipart) ou representados em formato Base64 (JSON).
- **Autenticação**:
  * **Exige Bearer Token**: Sim, cabeçalho `Authorization: Bearer <JWT_TOKEN>`.
  * **Guards Ativos**: `JwtAuthGuard` (Autenticação JWT) e `PermissionsGuard` (RBAC).
  * **MFA**: Não identificado na implementação atual.
  * **Regra de Permissão**: Exige que o usuário associado ao token possua a permissão `extractNutepExams` (vinculada no manifesto do módulo).

---

### Request

O endpoint suporta dois formatos de conteúdo (`Content-Type`). A aplicação móvel pode optar por qualquer um dos formatos descritos abaixo. É possível enviar **imagens e PDFs na mesma requisição** quando usando `multipart/form-data`.

#### Opção 1: `multipart/form-data` (Recomendada para Mobile)
Envia os arquivos binários diretamente, evitando o overhead de codificação Base64 no dispositivo mobile.

* **Headers**:
  ```http
  Content-Type: multipart/form-data
  Authorization: Bearer eyJhbGciOi...
  ```
* **Payload**:
  * `files`: Arquivo de imagem ou PDF binário (ou múltiplos arquivos sob a mesma chave em caso de laudo multipáginas).
  * *Tipos de arquivo aceitos (mimetypes)*: `image/jpeg`, `image/jpg`, `image/png`, `image/webp`, `application/pdf`.
  * *Tamanho máximo por arquivo*: **10 MB**.

#### Opção 2: `application/json`
Envia os documentos representados como strings em formato Base64 dentro de uma estrutura JSON.

* **Headers**:
  ```http
  Content-Type: application/json
  Authorization: Bearer eyJhbGciOi...
  ```
* **Payload (JSON)**:
  ```json
  {
    "images": [
      "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD...",
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
    ],
    "pdfs": [
      "data:application/pdf;base64,JVBERi0xLjQK..."
    ]
  }
  ```
  > **Nota**: Os campos `images` e `pdfs` são ambos opcionais, mas ao menos um deles deve conter pelo menos um item. É válido enviar apenas `images`, apenas `pdfs`, ou ambos combinados.

---

### Response

O retorno da API é envelopado em um objeto JSON contendo o status de sucesso, a data do processamento e a lista dos exames bioquímicos estruturados encontrados nos documentos enviados.

* **Payload (JSON - `201 Created`)**:
  ```json
  {
    "success": true,
    "extractedAt": "2026-07-20T13:46:21.123Z",
    "pacienteLaudo": "MARIA SILVA DA COSTA",
    "data": [
      {
        "data": "16/06/2026",
        "nome": "Fósforo",
        "resultado": "0.80",
        "unidade": "mg/dL",
        "referenciaMin": "2.5",
        "referenciaMax": "4.5"
      },
      {
        "data": "16/06/2026",
        "nome": "Potássio",
        "resultado": "3.10",
        "unidade": "mEq/L",
        "referenciaMin": "3.5",
        "referenciaMax": "5.1"
      },
      {
        "data": "15/06/2026",
        "nome": "Bilirrubina Total",
        "resultado": "1.38",
        "unidade": "mg/dL",
        "referenciaMin": "",
        "referenciaMax": "1.20"
      }
    ]
  }
  ```

#### Especificação dos Campos na Resposta:
* `pacienteLaudo`: Nome do paciente identificado no cabeçalho do documento (retorna string vazia `""` se não encontrado/ilegível).
* `data`: Data da coleta do exame no formato `DD/MM/AAAA`.
* `nome`: Nome padronizado do exame bioquímico extraído do documento (ex: `Fósforo`, `Potássio`, `Creatinina`, `Bilirrubina Total`, `Albumina`).
* `resultado`: O valor numérico de resultado extraído representado como string (para preservar decimais sem arredondamentos automáticos, usando ponto decimal `.`).
* `unidade`: Unidade de medida do laudo correspondente ao exame (ex: `mg/dL`, `mEq/L`, `g/dL`).
* `referenciaMin`: Limite inferior do intervalo de normalidade de referência como string. Retorna string vazia `""` se não houver ou for inaplicável.
* `referenciaMax`: Limite superior do intervalo de normalidade de referência como string. Retorna string vazia `""` se não houver ou for inaplicável.

---

### Status Codes

| Código HTTP | Significado | Motivo / Estrutura da Resposta |
| :--- | :--- | :--- |
| **201 Created** | Sucesso | Extração e OCR concluídos com sucesso. Retorna o JSON estruturado contendo a lista. |
| **400 Bad Request** | Erro de Entrada | Ausência de documentos na requisição, envio de formato inválido (ex: .docx, .xlsx) ou arquivo excedendo 10 MB.<br>```{"statusCode": 400, "message": "Nenhum documento de laudo foi enviado...", "error": "Bad Request"}``` |
| **401 Unauthorized** | Sem Autenticação | Cabeçalho `Authorization` ausente ou Bearer token inválido/expirado.<br>```{"statusCode": 401, "message": "Unauthorized"}``` |
| **403 Forbidden** | Sem Permissão | O usuário logado não possui a permissão requerida (`extractNutepExams`).<br>```{"statusCode": 403, "message": "Forbidden resource"}``` |
| **422 Unprocessable Entity** | Falha de OCR | O documento enviado está borrado, corrompido, ilegível ou o LLM falhou ao estruturar a resposta.<br>```{"statusCode": 422, "message": "A resposta retornada pela IA não pôde ser estruturada corretamente.", "error": "Unprocessable Entity"}``` |
| **502 Bad Gateway** | Falha Externa | Erro ou timeout na comunicação do servidor com as APIs de LLM da OpenAI.<br>```{"statusCode": 502, "message": "Falha na comunicação com a API da OpenAI: [erro]", "error": "Bad Gateway"}``` |

---

### Enums e Valores Fixos

* **Mimetypes Permitidos no Multipart** (`files`):
  * `image/jpeg`
  * `image/jpg`
  * `image/png`
  * `image/webp`
  * `application/pdf` *(novo na v1.1.0)*
* **Limite de Tamanho por Arquivo**: 10 MB
* Outros enums: *Não identificados na implementação atual.*

---

### Comportamento no App

Após o retorno bem-sucedido (`201 Created`), recomenda-se o seguinte comportamento no aplicativo móvel:
1. **Confirmação e Ajuste Visual**: Apresentar os dados extraídos em uma tela de conferência para que o usuário analise, valide os números e datas detectados pela IA e faça eventuais correções manuais antes de salvar definitivamente no prontuário do paciente.
2. **Atualização Reativa**: Atualizar a visualização do Laudo Evolutivo e o estado de exames do paciente adicionando a lista resultante de forma reativa.
3. **Indicador de Alteração**: Marcar visualmente em vermelho exames cujos resultados numéricos estejam fora do intervalo de referência (menor que `referenciaMin` ou maior que `referenciaMax`).

