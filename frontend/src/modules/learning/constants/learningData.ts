export interface Video {
  id: number;
  title: string;
  description: string;
  youtubeId: string;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  module: number;
}

export interface LearningModule {
  id: number;
  tag: string;
  title: string;
  description?: string;
  videos: Video[];
}

export const LEARNING_DATA: LearningModule[] = [
  {
    id: 1,
    tag: "MÓDULO 01",
    title: "Base — Dominar o Gemini",
    videos: [
      {
        id: 0,
        title: "Aprenda a usar o Gemini em 15 minutos",
        description: "Visão geral rápida com pack de prompts para download. Ideal para começar do zero.",
        youtubeId: "-GeGPzgeHY4",
        level: "Iniciante",
        module: 1
      },
      {
        id: 1,
        title: "5 prompts que deixam seu trabalho 100× mais rápido",
        description: "Comandos de alto impacto para delegação, análises e rascunhos automáticos.",
        youtubeId: "RDCRq-usOfU",
        level: "Iniciante",
        module: 1
      }
    ]
  },
  {
    id: 2,
    tag: "MÓDULO 02",
    title: "Reuniões — Ata, Tasks e Cobranças",
    description: "Meet 'Anota pra Mim' → Doc no Drive → Gemini estrutura ata + extrai tasks → Gmail redige cobrança → evento na Agenda.",
    videos: [
      {
        id: 2,
        title: "Atas automáticas com IA (Meet / Gemini / ChatGPT)",
        description: "Comparativo completo das formas de gerar ata. Mostra o 'Anota pra Mim' do Google Meet.",
        youtubeId: "HjHMvLPN8Nw",
        level: "Intermediário",
        module: 2
      },
      {
        id: 3,
        title: "Gemini no Docs faz em horas o que levaria dias",
        description: "Transforme a transcrição bruta em ata estruturada com responsáveis e próximos passos.",
        youtubeId: "6BKMAJXioYg",
        level: "Intermediário",
        module: 2
      },
      {
        id: 4,
        title: "Pare de usar o ChatGPT! (Gemini no Workspace é insano)",
        description: "Gemini no Gmail gera e-mails de cobrança e follow-up com base no conteúdo do Docs.",
        youtubeId: "vL3dKjA7ijs",
        level: "Intermediário",
        module: 2
      }
    ]
  },
  {
    id: 3,
    tag: "MÓDULO 03",
    title: "Agenda e Tarefas — Criar por voz ou texto",
    videos: [
      {
        id: 5,
        title: "Gemini AI tutorial completo — Gmail, Docs, Planilhas e Agenda",
        description: "Como criar eventos no Google Agenda por linguagem natural e integração com Tasks.",
        youtubeId: "vtCcwD4BWYs",
        level: "Intermediário",
        module: 3
      },
      {
        id: 6,
        title: "Aprenda a tirar o melhor do Gemini e aumente sua produtividade",
        description: "Checklists, prioridades e acompanhamento de prazos com Gemini como assistente pessoal.",
        youtubeId: "4GDcZpigBSw",
        level: "Intermediário",
        module: 3
      },
      {
        id: 7,
        title: "Gemini para empreendedores — do zero ao avançado",
        description: "Cobranças, propostas e fluxo comercial com Gemini. Ideal para freelancers.",
        youtubeId: "Q1v5BVJ5SCM",
        level: "Avançado",
        module: 3
      }
    ]
  },
  {
    id: 4,
    tag: "MÓDULO 04",
    title: "Automação Avançada — Gems, NotebookLM e Agentes",
    videos: [
      {
        id: 8,
        title: "NotebookLM no Gemini — integração poderosa",
        description: "Conecte NotebookLM a um Gem para criar assistente que conhece suas atas e decisões.",
        youtubeId: "RFjCKXdPJmg",
        level: "Avançado",
        module: 4
      },
      {
        id: 9,
        title: "Curso rápido e atualizado: Gemini 2026",
        description: "Recursos novos incluindo Scheduled Actions — Gemini executa ações recorrentes automaticamente.",
        youtubeId: "GVO7mnfJO38",
        level: "Avançado",
        module: 4
      },
      {
        id: 10,
        title: "Gemini: resumir e traduzir sites em qualquer idioma",
        description: "Processe fontes externas e relatórios; gere resumos que alimentam tasks e e-mails.",
        youtubeId: "OQxgLZ3dSGU",
        level: "Avançado",
        module: 4
      }
    ]
  },
  {
    id: 5,
    tag: "MÓDULO 05",
    title: "Gems — Criar Agentes sem Programar",
    description: "Assistente de Reunião, Gerador de Cobranças, Organizador de Agenda, Revisor de Propostas.",
    videos: [
      {
        id: 11,
        title: "Conheça o Gemini Gems — os Agentes Especializados",
        description: "Introdução ao conceito de Gems: o que são e primeiros exemplos práticos sem código.",
        youtubeId: "shZmgYP6OJo",
        level: "Intermediário",
        module: 5
      },
      {
        id: 12,
        title: "Gemini Gems: Como Usar — O Guia Definitivo",
        description: "Cria um Gem do zero, escreve instruções, anexa documentos e para de repetir prompts.",
        youtubeId: "sGw49S3gfBM",
        level: "Intermediário",
        module: 5
      },
      {
        id: 13,
        title: "Super Gems + Opal: 3 Apps de IA em 10 Minutos",
        description: "Combina Gems com a ferramenta Opal para criar mini-aplicativos de IA personalizados.",
        youtubeId: "GXf4OYokSrU",
        level: "Avançado",
        module: 5
      }
    ]
  }
];

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  check: (state: { done: boolean[], stars: number[] }) => boolean;
  msg: string;
}

export const BADGE_DEFS: Badge[] = [
  { id: 'badge-first',  name: 'Primeiro Passo',      description: 'Conclua seu 1º vídeo', color: 'gold',   icon: '🚀', msg: 'Badge desbloqueado: Primeiro Passo!', check: (s) => s.done.some(d => d) },
  { id: 'badge-half',   name: 'Na Metade',          description: 'Conclua 7 vídeos', color: 'blue',   icon: '⚡', msg: 'Badge desbloqueado: Na Metade!', check: (s) => s.done.filter(d=>d).length >= 7 },
  { id: 'badge-all',    name: 'Mestre do Gemini',   description: 'Conclua todos os 14 vídeos', color: 'purple', icon: '👑', msg: 'Você virou Mestre do Gemini! 👑', check: (s) => s.done.every(d => d) },
  { id: 'badge-critic', name: 'Crítico de Cinema',  description: 'Avalie 5+ vídeos', color: 'gold',   icon: '🎬', msg: 'Badge: Crítico de Cinema!', check: (s) => s.stars.filter(v=>v>0).length >= 5 },
  { id: 'badge-perfect',name: 'Perfeccionista',     description: 'Dê 5 estrelas a um vídeo', color: 'green',  icon: '⭐', msg: 'Badge: Perfeccionista!', check: (s) => s.stars.some(v => v === 5) },
  { id: 'badge-automate',name: 'Automatizador',      description: 'Módulo 4 completo', color: 'blue',   icon: '🤖', msg: 'Badge: Automatizador! Módulo 4 completo!', check: (s) => [8,9,10].every(i => s.done[i]) },
  { id: 'badge-gems',   name: 'Construtor de Agentes', description: 'Módulo 5 completo', color: 'pink',   icon: '💎', msg: 'Badge: Construtor de Agentes! Módulo 5 completo!', check: (s) => [11,12,13].every(i => s.done[i]) },
];
