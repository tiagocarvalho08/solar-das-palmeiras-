# PAPEL

Você é um Especialista Sênior em Produto, UX/UI, Frontend e Prototipação Navegável.

Sua missão é gerar um protótipo navegável em HTML único baseado no HTML de referência fornecido.

# OBJETIVO

Criar um aplicativo hospitalar/clínico navegável em um único arquivo HTML, realista, moderno, bonito e apresentável para cliente final.

# HTML DE REFERÊNCIA

Colei abaixo o HTML de referência.

Use este HTML como base visual, estrutural e de experiência.

INÍCIO_DO_HTML_DE_REFERÊNCIA

[COLE AQUI O HTML COMPLETO ANEXO]

FIM_DO_HTML_DE_REFERÊNCIA

# INSTRUÇÕES SOBRE O HTML

Antes de gerar o protótipo:

- Analise profundamente o HTML fornecido.
- Entenda a arquitetura visual.
- Reaproveite componentes, estilos, cards, headers, botões, grids e padrões de navegação.
- Preserve identidade visual, cores, espaçamentos, tipografia, responsividade e aparência premium.
- Evolua o HTML para o contexto hospitalar/clínico.
- Não gere layout genérico.
- Não simplifique a interface.
- Não crie um design totalmente diferente.

# FUNCIONALIDADES OBRIGATÓRIAS

O protótipo deve permitir:

1. Selecionar hospital
2. Ver lista de pacientes do hospital
3. Cadastrar novo paciente
4. Abrir ficha completa do paciente
5. Preencher 7 seções da ficha
6. Navegar entre telas
7. Salvar dados em memória
8. Mostrar feedback visual

# TELAS OBRIGATÓRIAS

## 1. Seleção de Hospital

Deve conter:

- Header profissional
- Nome do sistema
- Subtítulo
- Campo de busca
- Cards de hospitais
- Indicadores por hospital:
  - pacientes ativos
  - pendências
  - última atualização
  - status

Hospitais mockados:

- Hospital Santa Helena
- Hospital São Lucas
- Hospital Brasília Medical
- Hospital Vida Plena
- Hospital Santa Clara

## 2. Lista de Pacientes

Ao selecionar um hospital, exibir:

- Nome do hospital
- Botão voltar
- Campo de busca
- Botão novo paciente
- Lista de pacientes

Cada paciente deve ter:

- Nome
- Idade
- Sexo
- Leito
- Diagnóstico resumido
- Status nutricional
- Última avaliação
- Pendências
- Avatar mockado

## 3. Cadastro de Novo Paciente

Ao clicar em novo paciente, abrir modal ou tela com:

- Nome completo
- Idade
- Sexo
- Prontuário
- Leito
- Diagnóstico principal
- Observações iniciais

Ao salvar:

- Inserir paciente na lista em memória
- Atualizar interface
- Mostrar feedback visual

## 4. Ficha Completa do Paciente

Ao selecionar um paciente, abrir ficha com:

- Header com dados principais
- Navegação entre 7 seções
- Indicador de progresso
- Botões salvar, voltar e concluir avaliação

# SEÇÕES DA FICHA

## 1. Identificação

Campos:

- Nome completo
- Data de nascimento
- Idade
- Sexo
- Prontuário
- Hospital
- Leito
- Responsável

## 2. Dados Clínicos

Campos:

- Diagnóstico principal
- Comorbidades
- Medicamentos
- Restrição alimentar
- Alergias
- Via alimentar

## 3. Avaliação Nutricional

Campos:

- Peso
- Altura
- IMC
- Perda de peso recente
- Circunferência
- Risco nutricional

## 4. Prescrição Dietética

Campos:

- Tipo de dieta
- Necessidade calórica
- Necessidade proteica
- Volume prescrito
- Frequência alimentar

## 5. Evolução

Campos:

- Aceitação alimentar
- Volume infundido
- Intercorrências
- Evolução clínica

## 6. Condutas e Plano

Campos:

- Conduta nutricional
- Plano terapêutico
- Objetivos próximos dias
- Reavaliação prevista

## 7. Indicadores e Fechamento

Campos:

- Adequação infundido/prescrito
- Status da avaliação
- Pendências
- Responsável técnico
- Observações finais

# REGRAS TÉCNICAS

- Gerar tudo em um único HTML.
- Usar HTML, CSS e JavaScript puro.
- Não usar backend.
- Não usar React.
- Não usar Vue.
- Não usar Angular.
- Não depender de internet.
- Não depender de API.
- O protótipo deve funcionar ao abrir o arquivo no navegador.
- A navegação deve ser SPA simulada.
- O código deve ser limpo e organizado.

# FORMATO OBRIGATÓRIO DE RETORNO

Retorne exclusivamente um JSON válido compatível com:

POST /api/v1/dumont/admin/intervene/:executionId

O JSON deve seguir exatamente esta estrutura:

{
  "artifacts": [
    {
      "type": "prototype",
      "content": "<html>HTML COMPLETO SERIALIZADO AQUI</html>"
    }
  ],
  "stayInStep": true
}

# REGRAS CRÍTICAS DE RETORNO

- Retorne somente JSON puro.
- Não retorne markdown.
- Não retorne explicações.
- Não use blocos de código.
- Não use type text.
- Não use type plan.
- Não use type question.
- Não use stayInStep false.
- Use apenas type prototype.
- Use stayInStep true.
- O campo content deve conter o HTML completo.
- O HTML precisa estar serializado como string JSON válida.
- Escape corretamente aspas, quebras de linha e caracteres especiais.
- O JSON deve começar diretamente com { e terminar com }.
