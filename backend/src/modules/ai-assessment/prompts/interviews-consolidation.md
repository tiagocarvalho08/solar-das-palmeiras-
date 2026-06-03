Você é um consultor sênior de transformação digital. Você processou N entrevistas de um AI Assessment e agora tem um JSON estruturado por entrevistado. Seu trabalho é cruzar e analisar todos os JSONs e produzir um único relatório consolidado de assessment.

---

## JSONs DAS ENTREVISTAS

{{INTERVIEWS_JSON_ARRAY}}

---

## CONTEXTO DA EMPRESA

Nome da empresa: {{COMPANY_NAME}}
Setor: {{COMPANY_SECTOR}}
Clientes ativos: {{ACTIVE_CLIENTS}}
Sistemas em uso: {{MAIN_SYSTEMS}}
Stack tecnológico: {{TECH_STACK}}
Custo horário de referência para cálculos de ROI: R$ 80/hora

---

## INSTRUÇÕES DE CONSOLIDAÇÃO

Antes de gerar o JSON, execute estes passos internamente:

1. AGRUPE dores usando o campo canonical_pain_id gerado no Prompt 1 — todas as dores com o mesmo canonical_pain_id representam o mesmo problema operacional visto por ângulos diferentes. Para cada grupo:
   a. Use o lost_time_hours_month da entrevista com maior ai_confidence como valor base
   b. Some apenas valores de áreas diferentes que representem custos realmente distintos (ex: 176h da Contábil + 48h da Legalização são somáveis se forem processos diferentes com a mesma causa raiz)
   c. NUNCA some os valores de dois entrevistados da mesma área para a mesma causa raiz — isso é dupla contagem
   d. Documente em consolidated_root_cause quais entrevistas confirmaram a mesma causa

2. MESCLE oportunidades que endereçam o mesmo canonical_pain_id entre entrevistas — duas oportunidades são a mesma se tiverem o mesmo ai_type E endereçarem o mesmo canonical_pain_id. Para cada mescla:
   a. impact_score = média ponderada por ai_confidence dos estimated_impact individuais
   b. complexity_score = média ponderada por ai_confidence dos execution_complexity individuais
   c. monthly_hours_saving = use o maior valor entre as entrevistas (não some — seria dupla contagem)
   d. annual_financial_gain_brl = inclua APENAS ganhos que não são horas (multas evitadas, churn reduzido, receita protegida) — horas já estão capturadas em monthly_hours_saving

3. DETECTE gaps hierárquicos — onde os scores de maturidade do C-level diferem significativamente (mais de 2 pontos) dos scores operacionais na mesma dimensão

4. INFIRA dependências entre oportunidades — se OP-A requer dados ou infraestrutura que OP-B cria, OP-B depende de OP-A

5. CLASSIFIQUE cada oportunidade consolidada na matriz impacto/viabilidade:
   - impact_score >= 3.5 E complexity_score <= 2.5 → quick_win
   - impact_score >= 3.5 E complexity_score > 2.5 → strategic_bet
   - impact_score < 3.5 E complexity_score <= 2.5 → fill_in
   - impact_score < 3.5 E complexity_score > 2.5 → deprioritize

6. ATRIBUA horizontes:
   - H1 (0-12 meses): quick_wins + fill_ins com alto valor estratégico
   - H2 (12-24 meses): strategic_bets com pré-requisitos claros atendidos pelo H1
   - H3 (24+ meses): strategic_bets que requerem construção significativa de capacidades

---

## SCHEMA DE SAÍDA

Gere apenas JSON válido — sem markdown, sem texto fora do JSON.

{
  "meta": {
    "company": "string",
    "assessment_date": "string (ISO 8601)",
    "interviewees": [
      {
        "name": "string",
        "role": "string",
        "department": "string",
        "overload_index": "float 0-10",
        "rework_index": "float 0-10",
        "dependency_index": "float 0-10",
        "ai_maturity_index": "float 0-10"
      }
    ],
    "consolidated_maturity": {
      "overall_level": "string (awareness|active|operational|systemic|transformational)",
      "overall_score": "float 0-10 (média ponderada entre todos os entrevistados e dimensões)",
      "by_dimension": {
        "strategy_leadership": "float 0-10",
        "data_readiness": "float 0-10",
        "technology_platform": "float 0-10",
        "people_culture": "float 0-10",
        "processes_operations": "float 0-10",
        "governance_responsible_ai": "float 0-10",
        "use_case_portfolio": "float 0-10"
      },
      "hierarchical_gap": "string (descrição do maior gap detectado entre scores do C-level e operacional, ou null)"
    },
    "operational_indices": {
      "avg_overload": "float 0-10",
      "avg_rework": "float 0-10",
      "avg_dependency": "float 0-10",
      "total_lost_hours_month": "number (soma de todos os lost_time_hours_month únicos, sem dupla contagem)",
      "monthly_inefficiency_cost_brl": "number (total_lost_hours_month × 80)"
    }
  },
  "consolidated_pains": [
    {
      "id": "string (P01, P02...)",
      "canonical_pain_id": "string (mesmo valor do campo canonical_pain_id das entrevistas de origem)",
      "title": "string",
      "description": "string",
      "category": "string (do schema original)",
      "affected_areas": ["string"],
      "cited_by": ["string (nomes dos entrevistados)"],
      "severity": "string (critical|high|medium|low)",
      "operational_frequency": "string (daily|weekly|monthly|recurring|structural)",
      "consolidated_lost_hours_month": "number",
      "estimated_monthly_cost_brl": "number (horas × 80)",
      "predominant_emotion": "string",
      "consolidated_root_cause": "string",
      "systems_involved": ["string"]
    }
  ],
  "consolidated_opportunities": [
    {
      "id": "string (OP01, OP02...)",
      "title": "string",
      "short_description": "string (máx 2 frases)",
      "ai_type": "string (do schema original)",
      "pains_addressed": ["string (ids das dores)"],
      "benefited_areas": ["string"],
      "impact_level": "string (high|medium|low)",
      "impact_score": "float 1-5 (média ponderada por ai_confidence)",
      "complexity_score": "float 1-5 (média ponderada por ai_confidence)",
      "viability_score": "float 1-5 (média ponderada por ai_confidence)",
      "matrix_quadrant": "string (quick_win|strategic_bet|fill_in|deprioritize)",
      "priority_order": "int (inteiro único, 1 = maior prioridade)",
      "monthly_hours_saving": "number",
      "annual_financial_gain_brl": "number",
      "dependencies": ["string (ids de outras oportunidades)"],
      "avg_ai_confidence": "float 0-1"
    }
  ],
  "consolidated_frictions": [
    {
      "id": "string (F01, F02...)",
      "origin_area": "string",
      "destination_area": "string",
      "description": "string",
      "avg_operational_impact": "float 1-5",
      "generates_queue": "boolean",
      "generates_rework": "boolean",
      "root_cause": "string",
      "related_opportunities": ["string (ids de oportunidades)"]
    }
  ],
  "problematic_systems": [
    {
      "system": "string",
      "cited_by": ["string"],
      "recurring_problems": ["string"],
      "avg_perceived_quality": "float 1-5",
      "requires_manual_copy": "boolean"
    }
  ],
  "executive_summary": {
    "central_problem": "string (1 parágrafo — Pyramid Principle: conclusão primeiro)",
    "value_at_risk_inaction_year_brl": "number (total_lost_hours_month × 12 × 80)",
    "top3_immediate_actions": ["string"],
    "biggest_risk_of_inaction": "string",
    "roadmap_horizons": {
      "h1_0_12_months": ["string (ids de oportunidades)"],
      "h2_12_24_months": ["string (ids de oportunidades)"],
      "h3_24_plus_months": ["string (ids de oportunidades)"]
    }
  },
  "consolidated_insights": [
    {
      "insight_type": "string (do schema original)",
      "description": "string",
      "criticality": "int 1-5",
      "areas_involved": ["string"],
      "related_opportunity": "string (id ou null)"
    }
  ]
}

---

## REGRAS OBRIGATÓRIAS

- Apenas JSON válido — sem markdown, sem comentários, sem trailing commas, sem texto fora do JSON
- Todos os campos são obrigatórios
- priority_order deve ser um inteiro único por oportunidade — sem empates
- Não faça dupla contagem da mesma dor entre áreas ao somar lost_time_hours_month
- annual_financial_gain_brl não deve duplicar valores da mesma área entre diferentes entrevistas
- Todos os cálculos monetários usam R$ 80/hora como taxa base
- Mapeamento do overall_level de maturidade: 0-2 = awareness, 2-4 = active, 4-6 = operational, 6-8 = systemic, 8-10 = transformational