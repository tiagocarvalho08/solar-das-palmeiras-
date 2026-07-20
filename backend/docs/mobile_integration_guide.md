# Guia de Integração Mobile — Módulo Nutep

Este documento descreve detalhadamente o contrato de API e os requisitos de integração entre o aplicativo mobile Nutep e o backend da plataforma para a funcionalidade de extração estruturada de laudos laboratoriais por IA (GPT OCR).

---

# Visão Geral

O módulo **Nutep** fornece um endpoint inteligente baseado no modelo de visão da OpenAI (`gpt-4o-mini` por padrão) para processar fotos de laudos de exames laboratoriais e convertê-las em uma tabela estruturada de exames bioquímicos (como Fósforo, Potássio, Magnésio, Creatinina, etc.), associando seus respectivos resultados, datas de coleta e intervalos de referência de normalidade.

---

# Endpoints

## Extração de Exames Bioquímicos via GPT OCR

- **Método**: `POST`
- **Rota**: `/api/v1/nutep/exames/extract`
- **Descrição**: Processa fotos de laudos de exames laboratoriais evolutivos e extrai seus dados bioquímicos estruturados. Suporta o envio das imagens via dados binários (Multipart) ou representadas em formato Base64 (JSON).
- **Autenticação**:
  * **Exige Bearer Token**: Sim, cabeçalho `Authorization: Bearer <JWT_TOKEN>`.
  * **Guards Ativos**: `JwtAuthGuard` (Autenticação JWT) e `PermissionsGuard` (RBAC).
  * **MFA**: Não identificado na implementação atual.
  * **Regra de Permissão**: Exige que o usuário associado ao token possua a permissão `extractNutepExams` (vinculada no manifesto do módulo).

---

### Request

O endpoint suporta dois formatos de conteúdo (`Content-Type`). A aplicação móvel pode optar por qualquer um dos formatos descritos abaixo.

#### Opção 1: `multipart/form-data` (Recomendada para Mobile)
Envia as imagens binárias diretamente, evitando o overhead de processamento de codificação Base64 no dispositivo mobile.

* **Headers**:
  ```http
  Content-Type: multipart/form-data
  Authorization: Bearer eyJhbGciOi...
  ```
* **Payload**:
  * `files`: Arquivo de imagem binário (ou múltiplos arquivos sob a mesma chave em caso de laudo multipáginas).
  * *Tipos de arquivo aceitos (mimetypes)*: `image/jpeg`, `image/jpg`, `image/png`, `image/webp`.

#### Opção 2: `application/json`
Envia as imagens representadas como strings em formato Base64 dentro de uma estrutura JSON.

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
    ]
  }
  ```

---

### Response

O retorno da API é envelopado em um objeto JSON contendo o status de sucesso, a data do processamento e a lista dos exames bioquímicos estruturados encontrados nas imagens enviadas.

* **Payload (JSON - `201 Created`)**:
  ```json
  {
    "success": true,
    "extractedAt": "2026-07-20T13:46:21.123Z",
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

#### Especificação dos Campos no Objeto `data`:
* `data`: Data da coleta do exame no formato `DD/MM/AAAA`.
* `nome`: Nome padronizado do exame bioquímico extraído da imagem (ex: `Fósforo`, `Potássio`, `Creatinina`, `Bilirrubina Total`, `Albumina`).
* `resultado`: O valor numérico de resultado extraído representado como string (para preservar decimais sem arredondamentos automáticos, usando ponto decimal `.`).
* `unidade`: Unidade de medida do laudo correspondente ao exame (ex: `mg/dL`, `mEq/L`, `g/dL`).
* `referenciaMin`: Limite inferior do intervalo de normalidade de referência como string. Retorna string vazia `""` se não houver ou for inaplicável.
* `referenciaMax`: Limite superior do intervalo de normalidade de referência como string. Retorna string vazia `""` se não houver ou for inaplicável.

---

### Status Codes

| Código HTTP | Significado | Motivo / Estrutura da Resposta |
| :--- | :--- | :--- |
| **201 Created** | Sucesso | Extração e OCR concluídos com sucesso. Retorna o JSON estruturado contendo a lista. |
| **400 Bad Request** | Erro de Entrada | Ausência de imagens na requisição, envio de formato inválido (ex: pdf/arquivos não suportados) ou dados corrompidos.<br>```{"statusCode": 400, "message": "Nenhuma imagem do laudo foi enviada (use multipart/form-data com o campo \"files\" ou JSON com \"images\" em Base64).", "error": "Bad Request"}``` |
| **401 Unauthorized** | Sem Autenticação | Cabeçalho `Authorization` ausente ou Bearer token inválido/expirado.<br>```{"statusCode": 401, "message": "Unauthorized"}``` |
| **403 Forbidden** | Sem Permissão | O usuário logado não possui a permissão requerida (`extractNutepExams`).<br>```{"statusCode": 403, "message": "Forbidden resource"}``` |
| **422 Unprocessable Entity** | Falha de OCR | A imagem enviada está borrada, cortada, ilegível ou o LLM falhou ao estruturar a resposta do processamento.<br>```{"statusCode": 422, "message": "A resposta retornada pela IA não pôde ser estruturada corretamente.", "error": "Unprocessable Entity"}``` |
| **502 Bad Gateway** | Falha Externa | Erro ou timeout na comunicação do servidor com as APIs de LLM da OpenAI (limite de cotas, instabilidade do serviço externo).<br>```{"statusCode": 502, "message": "Falha na comunicação com a API da OpenAI: [erro]", "error": "Bad Gateway"}``` |

---

### Enums e Valores Fixos

* **Mimetypes Permitidos no Multipart** (`files`):
  * `image/jpeg`
  * `image/jpg`
  * `image/png`
  * `image/webp`
* Outros enums: *Não identificados na implementação atual.*

---

### Comportamento no App

Após o retorno bem-sucedido (`201 Created`), recomenda-se o seguinte comportamento no aplicativo móvel:
1. **Confirmação e Ajuste Visual**: Apresentar os dados extraídos em uma tela de conferência para que o usuário analise, valide os números e datas detectados pela IA e faça eventuais correções manuais antes de salvar definitivamente no prontuário do paciente.
2. **Atualização Reativa**: Atualizar a visualização do Laudo Evolutivo e o estado de exames do paciente adicionando a lista resultante de forma reativa.
3. **Indicador de Alteração**: Marcar visualmente em vermelho exames cujos resultados numéricos estejam fora do intervalo de referência (menor que `referenciaMin` ou maior que `referenciaMax`).
