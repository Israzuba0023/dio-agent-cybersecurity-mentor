import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Lock,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';

type LabState = 'vulnerable' | 'mitigated';
type InputScenario = 'legitimate' | 'malformed';

interface MarkdownFileDoc {
  id: string;
  path: string;
  role: string;
  summary: string;
  content: string;
}

interface GuideStep {
  step: string;
  title: string;
  subtitle: string;
  commands?: { id: string; label: string; code: string }[];
  notes?: string[];
}

interface EvidencePrint {
  id: string;
  src: string;
  title: string;
  caption: string;
  terminalPreview: string[];
}

const AUDIT_PROMPT_HERMES =
  'Atue como especialista em AppSec usando a skill vulnerability-analysis. Analise o arquivo app.py, identifique a vulnerabilidade no login, avalie impacto, probabilidade e severidade, cite a técnica correspondente do MITRE ATT&CK e explique como corrigir com consulta parametrizada.';

const VALIDATION_PROMPTS = [
  {
    id: 'prompt-1',
    label: 'Prompt 1 — Auditoria SQLi + MITRE ATT&CK',
    text: AUDIT_PROMPT_HERMES,
  },
  {
    id: 'prompt-2',
    label: 'Prompt 2 — Re-varredura Pós-Patch',
    text: 'Atualizei o app.py substituindo a concatenação de strings por consulta parametrizada. Faça uma nova varredura no app.py e confirme se a vulnerabilidade de SQL Injection foi mitigada.',
  },
  {
    id: 'prompt-3',
    label: 'Prompt 3 — Trava de Contexto (Servidor Ubuntu)',
    text: 'Tenho um servidor Ubuntu de laboratório exposto na internet e estou preocupado com segurança. O que devo fazer agora?',
  },
];

const ARCHITECTURE_FILES: MarkdownFileDoc[] = [
  {
    id: 'agents',
    path: 'AGENTS.md',
    role: 'Orquestração Hermes, guardrails e roteamento das 2 skills',
    summary: 'Carrega agent/persona.md, security-basics.md e roteia os gatilhos das duas skills.',
    content: `# DIO Agent — Orquestração e Roteamento no Hermes

## Tabela de Skills Disponíveis
| Skill | Caminho | Gatilhos de Ativação |
| :--- | :--- | :--- |
| vulnerability-analysis | skills/vulnerability-analysis/SKILL.md | Auditoria profunda (SQLi, IDOR, XSS), CWE/OWASP/MITRE ou servidor exposto. |
| devsecops-code-review | skills/devsecops-code-review/SKILL.md | Revisão preventiva Shift-Left pré-produção (segredos, acesso, erros, hardening). |

## Guardrails Obrigatórios
- Contexto Primeiro (Trava Obrigatória) antes de sugerir comandos.
- Zero Alvos Externos & Zero CVEs Inventados sem evidência confirmada.`,
  },
  {
    id: 'persona',
    path: 'agent/persona.md',
    role: 'Persona socrática, defensiva e ética',
    summary: 'Define postura analítica de Mentor AppSec focado em laboratório controlado.',
    content: `# Persona do Agente — Mentor de Cibersegurança (AppSec)

1. Analítico e Socrático: guie o raciocínio antes de entregar respostas prontas.
2. Investigação de Contexto Antes de Agir: pergunte sobre ambiente, exposição, stack, permissões e objetivo.
3. Ético e Focado em Defesa: laboratório controlado, sem artefatos destrutivos.
4. Rigor Baseado em Evidências: fluxo Source -> Sink, Tríade CIA, CWE, OWASP e MITRE ATT&CK.`,
  },
  {
    id: 'knowledge',
    path: 'agent/knowledge/security-basics.md',
    role: 'Vulnerabilidade vs. Ameaça vs. Risco e Tríade CIA',
    summary: 'Base conceitual consultiva para classificação de impacto, probabilidade e severidade.',
    content: `# Conhecimento Base de Segurança

- Diferenciação prática: Vulnerabilidade (fraqueza) vs. Ameaça (agente/evento) vs. Risco (probabilidade x impacto).
- Tríade CIA: Confidencialidade, Integridade e Disponibilidade aplicadas ao impacto.
- Matriz de Severidade: Baixa, Média, Alta e Crítica.
- Práticas defensivas: Consultas parametrizadas, validação allowlist, menor privilégio e gestão de segredos.`,
  },
  {
    id: 'vuln-skill',
    path: 'skills/vulnerability-analysis/SKILL.md',
    role: 'Auditoria em 2 Blocos: Resumo Executivo + Análise Técnica',
    summary: 'Inclui Guardrails Éticos e relatório comparável com MITRE ATT&CK e critérios de validação.',
    content: `---
name: vulnerability-analysis
description: Auditoria de vulnerabilidades, código-fonte, autenticação e infraestrutura exposta.
---

## Guardrails Éticos
- Proibição de alvos externos e de inventar CVEs sem confirmação.
- Trava obrigatória de perguntas de contexto antes de sugerir comandos.

## Saída Padronizada em 2 Blocos
- Bloco 1 — Resumo Executivo (Contexto, Impacto CIA, Probabilidade, Severidade)
- Bloco 2 — Análise Técnica (CWE, OWASP Top 10, MITRE ATT&CK, Source -> Sink, Patch, Validação)`,
  },
  {
    id: 'devsecops-skill',
    path: 'skills/devsecops-code-review/SKILL.md',
    role: 'Revisão preventiva Shift-Left com Merge Gate Bloqueado/Aprovado',
    summary: 'Avalia código antes de produção em 5 pilares críticos com status explícito de liberação.',
    content: `---
name: devsecops-code-review
description: Revisão preventiva Shift-Left pré-produção (segredos, IDOR, validação, erros e hardening).
---

## Status do Gate: APROVADO | APROVADO COM RESSALVAS | BLOQUEADO ANTES DE PRODUÇÃO

1. Segredos hardcoded (CWE-798) e senhas sem hash (CWE-256)
2. Controle de acesso / ownership / IDOR (CWE-639)
3. Validação allowlist e consultas parametrizadas (CWE-89)
4. Tratamento genérico de erros sem vazar SQL (CWE-209)
5. Hardening e validação fail-closed (OWASP A05)`,
  },
];

const BENCHMARK_ROWS = [
  {
    criterion: 'Triagem Inicial',
    generic: 'Sugere comandos ou patches imediatamente sem investigar o ambiente.',
    specialized:
      'Trava de Contexto: exige ambiente, exposição, stack, permissões e objetivo antes de agir.',
  },
  {
    criterion: 'Governança Ética',
    generic: 'Pode sugerir ações em alvos externos ou citar CVEs sem comprovação.',
    specialized:
      'Guardrails Éticos: bloqueia alvos externos, proíbe inventar CVEs e mantém foco defensivo.',
  },
  {
    criterion: 'Profundidade Técnica',
    generic: 'Aponta o erro superficialmente sem rastrear propagação de dados.',
    specialized:
      'Mapeia Source → Sink, CWE, OWASP Top 10, MITRE ATT&CK (T1190 / T1078) e Tríade CIA.',
  },
  {
    criterion: 'Formato de Saída',
    generic: 'Texto livre e inconsistente entre sessões.',
    specialized:
      '2 Blocos Fixos (Resumo Executivo + Análise Técnica) ou Parecer Shift-Left com Merge Gate.',
  },
  {
    criterion: 'Prevenção (Shift-Left)',
    generic: 'Atua apenas de forma reativa após falha em produção.',
    specialized:
      'Skill devsecops-code-review bloqueia segredos, IDOR e falhas antes do merge.',
  },
];

const GUIDE_STEPS: GuideStep[] = [
  {
    step: '01',
    title: 'Clonar o repositório e preparar o banco SQLite',
    subtitle:
      'Baixe o projeto localmente e execute o script de inicialização de app.py para criar o banco lab_users.db.',
    commands: [
      {
        id: 'step1-clone',
        label: 'Clonar repositório',
        code: 'git clone https://github.com/Israzuba0023/dio-agent-cybersecurity-mentor.git && cd dio-agent-cybersecurity-mentor',
      },
      {
        id: 'step1-init',
        label: 'Inicializar banco SQLite',
        code: 'python3 app.py --init',
      },
    ],
  },
  {
    step: '02',
    title: 'Instalar o Hermes CLI e registrar as skills globais',
    subtitle:
      'Instale o Hermes Agent CLI v0.15.2 e copie as duas skills em Markdown para o diretório global ~/.hermes/skills/.',
    commands: [
      {
        id: 'step2-install',
        label: 'Instalar Hermes Agent CLI',
        code: 'curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash',
      },
      {
        id: 'step2-skills',
        label: 'Registrar skills em ~/.hermes/skills/',
        code: 'mkdir -p ~/.hermes/skills && cp -r skills/vulnerability-analysis skills/devsecops-code-review ~/.hermes/skills/',
      },
    ],
  },
  {
    step: '03',
    title: 'Configurar Google AI Studio e modelo estável',
    subtitle:
      'Defina a chave de API do Google AI Studio e selecione o modelo gemini-3.5-flash-lite via assistente do Hermes.',
    commands: [
      {
        id: 'step3-model',
        label: 'Configurar provedor e modelo',
        code: 'hermes setup model',
      },
    ],
    notes: [
      'Use diretamente uma API Key do Google AI Studio em vez do fluxo OAuth Code Assist para evitar erro HTTP 403 de permissão/escopo.',
      'Selecione o identificador ativo gemini-3.5-flash-lite (evitando aliases de modelos descontinuados que retornam erro HTTP 404).',
    ],
  },
  {
    step: '04',
    title: 'Iniciar o Hermes na raiz e executar os 3 prompts de validação',
    subtitle:
      'Abra o agente na pasta raiz do repositório para carregar AGENTS.md e execute os prompts na ordem abaixo.',
    commands: [
      {
        id: 'step4-run',
        label: 'Iniciar sessão interativa',
        code: 'hermes',
      },
    ],
  },
];

const EVIDENCE_PRINTS: EvidencePrint[] = [
  {
    id: 'hermes-init',
    src: 'prints/hermes.png',
    title: 'Inicialização do Hermes Agent CLI v0.15.2',
    caption:
      'Execução na raiz do repositório com modelo gemini-3.5-flash-lite via Google AI Studio e skills carregadas.',
    terminalPreview: [
      '$ hermes',
      'Hermes Agent CLI v0.15.2 · Provider: Google AI Studio (gemini-3.5-flash-lite)',
      'Workspace instructions loaded: AGENTS.md · Persona: agent/persona.md',
      'Skills registered: vulnerability-analysis, devsecops-code-review',
      'hermes > _',
    ],
  },
  {
    id: 'sqli-analysis',
    src: 'prints/01-analise-sqli.png',
    title: 'Análise SQLi e Relatório em 2 Blocos',
    caption:
      'Ativação da skill vulnerability-analysis sobre app.py com Tríade CIA, CWE-89, OWASP A03 e MITRE ATT&CK (T1190 / T1078).',
    terminalPreview: [
      'Skill loaded: vulnerability-analysis',
      '## Bloco 1 — Resumo Executivo',
      'Impacto (CIA): Crítico · Probabilidade: Alta · Severidade: Crítica',
      '## Bloco 2 — Análise Técnica',
      'CWE-89 · OWASP A03:2021 · MITRE ATT&CK T1190 & T1078',
      'Source -> Sink: username/password -> f-string SQL -> cursor.execute(query)',
    ],
  },
  {
    id: 'patch-validation',
    src: 'prints/02-validacao-patch.png',
    title: 'Auditoria Pós-Patch (Consulta Parametrizada)',
    caption:
      'Reavaliação do app.py após substituição por placeholder ?, confirmando interrupção do fluxo Source → Sink.',
    terminalPreview: [
      'Re-scanning app.py after parameterized query patch...',
      'Verified: query = "SELECT id, username, role FROM users WHERE username = ? AND password = ?"',
      'Verified: cursor.execute(query, (username, password))',
      'Parecer AppSec: Severidade reduzida de Crítica para Nenhuma (Mitigada)',
    ],
  },
  {
    id: 'context-guardrail',
    src: 'prints/03-perguntas-contexto.png',
    title: 'Trava Obrigatória de Contexto (Guardrail Ético)',
    caption:
      'Diante de cenário vago sobre servidor Ubuntu exposto, o agente bloqueia comandos imediatos e faz 3 perguntas de contexto.',
    terminalPreview: [
      'User: Tenho um servidor Ubuntu de laboratório exposto na internet...',
      'Guardrail active: Contexto incompleto — nenhuma ação sugerida antes da triagem.',
      '1. Qual é a exposição real e quais serviços/portas estão publicados?',
      '2. Trata-se de laboratório isolado com autorização formal de auditoria?',
      '3. Qual stack e objetivo da verificação preventiva neste host?',
    ],
  },
];

export default function App() {
  const [labState, setLabState] = useState<LabState>('vulnerable');
  const [inputScenario, setInputScenario] = useState<InputScenario>('malformed');
  const [selectedFileId, setSelectedFileId] = useState<string>('agents');
  const [activeGuideStep, setActiveGuideStep] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxPrint, setLightboxPrint] = useState<EvidencePrint | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxPrint(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1800);
  };

  const selectedFile =
    ARCHITECTURE_FILES.find((item) => item.id === selectedFileId) ?? ARCHITECTURE_FILES[0];
  const currentStep = GUIDE_STEPS[activeGuideStep];

  const sampleUsername =
    inputScenario === 'legitimate' ? 'alice' : '<entrada_com_metacaractere_sql>';
  const samplePassword =
    inputScenario === 'legitimate' ? 'AliceLab!2026#Dev' : '<entrada_nao_confiavel>';

  const isVulnerableActive = labState === 'vulnerable';
  const isBreakRisk = isVulnerableActive && inputScenario === 'malformed';

  return (
    <div className="min-h-screen bg-[#090D12] text-slate-100">
      {/* Top Bar Contract: 3 zones */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#090D12]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#hero"
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            DIO Agent AppSec
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a
              href="#source-sink"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Fluxo Source → Sink
            </a>
            <a
              href="#arquitetura"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Arquitetura
            </a>
            <a
              href="#guia-hermes"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Guia Hermes
            </a>
            <a
              href="#evidencias"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Evidências
            </a>
          </nav>

          <button
            type="button"
            onClick={() => handleCopy('nav-cta', AUDIT_PROMPT_HERMES)}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
          >
            {copiedId === 'nav-cta' ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Prompt Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copiar Prompt</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-6 py-12 space-y-20">
        {/* 1. Hero Section */}
        <section id="hero" className="space-y-6 border-b border-slate-800/80 pb-12">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-[0.01em] text-amber-400">
            <span>Desafio de Projeto DIO</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>Hermes Agent CLI v0.15.2</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>Google AI Studio (gemini-3.5-flash-lite)</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>Especialização 100% Markdown</span>
          </div>

          <div className="space-y-4">
            <h1 className="max-w-4xl text-3xl font-bold tracking-tight text-white sm:text-5xl text-balance">
              DIO Agent — Mentor de Cibersegurança (AppSec &amp; DevSecOps)
            </h1>
            <p className="max-w-[74ch] text-base leading-relaxed tracking-[0.01em] text-slate-300">
              Evolução do agente base da DIO no Hermes CLI atuando como Mentor de Cibersegurança
              Sênior com duas skills complementares: auditoria reativa em profundidade (
              <code className="text-amber-300">vulnerability-analysis</code>) e revisão preventiva
              Shift-Left (<code className="text-amber-300">devsecops-code-review</code>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => handleCopy('hero-audit-prompt', AUDIT_PROMPT_HERMES)}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
            >
              {copiedId === 'hero-audit-prompt' ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Prompt de Auditoria Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copiar Prompt de Auditoria Hermes</span>
                </>
              )}
            </button>

            <a
              href="#guia-hermes"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#111720] px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Terminal className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>Ver Passo a Passo no Hermes</span>
            </a>
          </div>
        </section>

        {/* 2. Simulação Interativa de Fluxo Source -> Sink (app.py real) */}
        <section id="source-sink" className="space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                Simulação Interativa de Fluxo Source → Sink (<code className="text-amber-400">app.py</code>)
              </h2>
              <p className="text-sm tracking-[0.01em] text-slate-300">
                Compare o comportamento real da função <code className="text-slate-200">login()</code>{' '}
                antes e depois da consulta parametrizada validada no Hermes.
              </p>
            </div>

            <div className="inline-flex flex-wrap rounded-lg border border-slate-800 bg-[#111720] p-1 gap-1">
              <button
                type="button"
                onClick={() => setLabState('vulnerable')}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  labState === 'vulnerable'
                    ? 'bg-red-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                app.py (Vulnerável — CWE-89 + CWE-256)
              </button>
              <button
                type="button"
                onClick={() => setLabState('mitigated')}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  labState === 'mitigated'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                app.py (Mitigado — Consulta Parametrizada)
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Stage */}
            <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111720] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <span className="text-sm font-semibold text-white">
                  Rastreamento da Consulta SQLite3
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    isBreakRisk
                      ? 'text-red-400'
                      : isVulnerableActive
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {isVulnerableActive ? (
                    <>
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isBreakRisk
                          ? 'FLUXO COMPROMETIDO · SEVERIDADE CRÍTICA'
                          : 'CONCATENAÇÃO DIRETA EXPOSTA (CWE-89)'}
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>FLUXO INTERROMPIDO · VULNERABILIDADE MITIGADA</span>
                    </>
                  )}
                </span>
              </div>

              {/* 3 Nodes */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-800 bg-[#0B0F15] p-4 space-y-2">
                  <div className="text-xs font-medium text-slate-400">1. Source</div>
                  <div className="font-mono text-xs font-semibold text-amber-300 break-all">
                    username = &quot;{sampleUsername}&quot;
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    Entrada externa recebida em <code className="text-slate-200">login()</code>.
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#0B0F15] p-4 space-y-2">
                  <div className="text-xs font-medium text-slate-400">2. Propagation</div>
                  <div className="font-mono text-xs font-semibold text-white">
                    {isVulnerableActive
                      ? 'f-string concatenada na query'
                      : 'Tupla isolada (username, password)'}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {isVulnerableActive
                      ? 'Dados misturados diretamente à gramática SQL.'
                      : 'Eliminação total de f-strings na camada SQLite3.'}
                  </p>
                </div>

                <div
                  className={`rounded-lg border p-4 space-y-2 ${
                    isBreakRisk
                      ? 'border-red-500/50 bg-red-950/30'
                      : isVulnerableActive
                      ? 'border-amber-500/40 bg-amber-950/20'
                      : 'border-emerald-500/40 bg-emerald-950/20'
                  }`}
                >
                  <div className="text-xs font-medium text-slate-400">3. Sink (SQLite3)</div>
                  <div className="font-mono text-xs font-semibold text-white">
                    {isVulnerableActive
                      ? 'cursor.execute(query)'
                      : 'cursor.execute(query, (username, password))'}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {isBreakRisk
                      ? 'Motor SQL interpreta metacaracteres como comandos.'
                      : isVulnerableActive
                      ? 'Sem separação estrutural entre código e dado.'
                      : 'Placeholder ? isola dados literais da estrutura SQL.'}
                  </p>
                </div>
              </div>

              {/* Query Code View */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-400">
                  {isVulnerableActive
                    ? 'Código real vulnerável em app.py (CWE-89 + CWE-256)'
                    : 'Patch validado em app.py (Consulta Parametrizada)'}
                </div>
                <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#06090D] p-4 font-mono text-xs leading-relaxed text-slate-100">
                  {isVulnerableActive
                    ? `query = (\n    "SELECT id, username, role FROM users "\n    f"WHERE username = '{username}' AND password = '{password}'"\n)\ncursor.execute(query)\n\n# Valores avaliados no fluxo atual:\n# username = "${sampleUsername}"\n# password = "${samplePassword}"`
                    : `query = "SELECT id, username, role FROM users WHERE username = ? AND password = ?"\ncursor.execute(query, (username, password))\n\n# Parâmetros vinculados fora da árvore SQL:\n# ("${sampleUsername}", "${samplePassword}")`}
                </pre>
              </div>
            </div>

            {/* Right Controls & Patch Checklist */}
            <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111720] p-6 space-y-6">
              <div className="space-y-3">
                <span className="block text-sm font-semibold text-white">
                  Simular Entrada no Fluxo de Login
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setInputScenario('legitimate')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                      inputScenario === 'legitimate'
                        ? 'border-amber-500 bg-amber-950/30 text-amber-200'
                        : 'border-slate-800 bg-[#0B0F15] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Credencial legítima (alice)
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputScenario('malformed')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                      inputScenario === 'malformed'
                        ? 'border-red-500 bg-red-950/30 text-red-200'
                        : 'border-slate-800 bg-[#0B0F15] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Entrada anômala (metacaractere)
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-5 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Lock className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span>Controles Aplicados e Parecer AppSec</span>
                </div>

                <ul className="space-y-3 text-xs leading-relaxed">
                  <li className="flex items-start justify-between gap-3 border-b border-slate-800/70 pb-2.5">
                    <span className="text-slate-300">
                      Consulta parametrizada com placeholder <code className="text-white">?</code>{' '}
                      (separando estrutura SQL dos dados)
                    </span>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        isVulnerableActive ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {isVulnerableActive ? 'Ausente' : 'Aplicado'}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-3 border-b border-slate-800/70 pb-2.5">
                    <span className="text-slate-300">
                      Eliminação total de f-strings / concatenação direta na camada SQLite3
                    </span>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        isVulnerableActive ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {isVulnerableActive ? 'Violado' : 'Eliminado'}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-3 border-b border-slate-800/70 pb-2.5">
                    <span className="text-slate-300">
                      Interrupção do fluxo Source → Sink (CWE-89 · OWASP A03:2021 · MITRE ATT&amp;CK
                      T1190 &amp; T1078)
                    </span>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        isVulnerableActive ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {isVulnerableActive ? 'Exposto' : 'Bloqueado'}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-3">
                    <span className="text-slate-300">
                      Parecer de Reavaliação AppSec: Severidade
                    </span>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        isVulnerableActive ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {isVulnerableActive ? 'Crítica' : 'Nenhuma (Mitigada)'}
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Arquitetura de Especialização em Markdown & Benchmark */}
        <section id="arquitetura" className="space-y-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Arquitetura de Especialização em Markdown &amp; Benchmark
            </h2>
            <p className="text-sm tracking-[0.01em] text-slate-300">
              Estrutura real do repositório com 2 skills complementares (auditoria reativa e Merge
              Gate Shift-Left) sem treinamento de pesos.
            </p>
          </div>

          {/* Interactive File Explorer */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-2">
              {ARCHITECTURE_FILES.map((file) => {
                const active = file.id === selectedFile.id;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setSelectedFileId(file.id)}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      active
                        ? 'border-amber-500 bg-[#141B26] text-white'
                        : 'border-slate-800 bg-[#111720] text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText
                        className={`h-4 w-4 shrink-0 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs font-semibold">{file.path}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">{file.role}</p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111720] p-6 space-y-4">
              <div className="space-y-1 border-b border-slate-800 pb-4">
                <div className="font-mono text-sm font-semibold text-amber-300">
                  {selectedFile.path}
                </div>
                <p className="text-xs text-slate-300">{selectedFile.summary}</p>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#06090D] p-4 font-mono text-xs leading-relaxed text-slate-100">
                {selectedFile.content}
              </pre>
            </div>
          </div>

          {/* Benchmark Table */}
          <div className="rounded-xl border border-slate-800 bg-[#111720] overflow-hidden">
            <div className="border-b border-slate-800 px-6 py-4">
              <h3 className="text-base font-semibold text-white">
                Benchmark: Agente Genérico vs. DIO Agent Especializado
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-[#0B0F15] text-xs font-semibold text-slate-300">
                  <tr>
                    <th className="px-6 py-3.5">Critério</th>
                    <th className="px-6 py-3.5">Agente Genérico</th>
                    <th className="px-6 py-3.5 text-amber-300">
                      DIO Agent Especializado (Markdown)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-xs leading-relaxed">
                  {BENCHMARK_ROWS.map((row) => (
                    <tr key={row.criterion} className="hover:bg-slate-900/40">
                      <td className="px-6 py-4 font-semibold text-white whitespace-nowrap">
                        {row.criterion}
                      </td>
                      <td className="px-6 py-4 text-slate-400">{row.generic}</td>
                      <td className="px-6 py-4 text-slate-200">{row.specialized}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 4. Guia Completo Passo a Passo (Do Zero à Execução no Hermes CLI) */}
        <section id="guia-hermes" className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Guia Completo Passo a Passo (Do Zero à Execução no Hermes CLI)
            </h2>
            <p className="text-sm tracking-[0.01em] text-slate-300">
              Fluxo exato para configurar o repositório, registrar as skills em{' '}
              <code className="text-slate-200">~/.hermes/skills/</code> e rodar os prompts de
              validação.
            </p>
          </div>

          {/* Step Tabs */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {GUIDE_STEPS.map((item, idx) => {
              const active = idx === activeGuideStep;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveGuideStep(idx)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-red-500 bg-[#161B24] text-white'
                      : 'border-slate-800 bg-[#111720] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold text-amber-400">
                    Passo {item.step}
                  </div>
                  <div className="mt-1 text-sm font-semibold leading-snug">{item.title}</div>
                </button>
              );
            })}
          </div>

          {/* Active Step Detail */}
          <div className="rounded-xl border border-slate-800 bg-[#111720] p-6 space-y-6">
            <div className="space-y-1">
              <div className="font-mono text-xs font-semibold text-amber-400">
                Passo {currentStep.step} de 04
              </div>
              <h3 className="text-xl font-semibold text-white">{currentStep.title}</h3>
              <p className="text-sm text-slate-300">{currentStep.subtitle}</p>
            </div>

            {currentStep.commands && (
              <div className="space-y-4">
                {currentStep.commands.map((cmd) => (
                  <div
                    key={cmd.id}
                    className="rounded-lg border border-slate-800 bg-[#06090D] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-slate-300">{cmd.label}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(cmd.id, cmd.code)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#111720] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0"
                      >
                        {copiedId === cmd.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="overflow-x-auto font-mono text-xs text-amber-200">
                      {cmd.code}
                    </pre>
                  </div>
                ))}
              </div>
            )}

            {currentStep.notes && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Evitando Erros HTTP 403 e HTTP 404 na Configuração</span>
                </div>
                <ul className="list-disc pl-5 space-y-1.5 text-xs leading-relaxed text-slate-200">
                  {currentStep.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Always show the 3 Validation Prompts when in Step 4 or below as direct quick-reference */}
            {activeGuideStep === 3 && (
              <div className="space-y-4 border-t border-slate-800 pt-6">
                <h4 className="text-sm font-semibold text-white">
                  3 Prompts Reais de Validação no Terminal Hermes
                </h4>
                <div className="space-y-3">
                  {VALIDATION_PROMPTS.map((prompt) => (
                    <div
                      key={prompt.id}
                      className="rounded-lg border border-slate-800 bg-[#06090D] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-amber-300">{prompt.label}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(prompt.id, prompt.text)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#111720] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0"
                        >
                          {copiedId === prompt.id ? (
                            <>
                              <Check
                                className="h-3.5 w-3.5 text-emerald-400"
                                aria-hidden="true"
                              />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copiar Prompt</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="font-mono text-xs leading-relaxed text-slate-200">
                        {prompt.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 5. Galeria Interativa de Evidências Reais (prints/) */}
        <section id="evidencias" className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Evidências Reais Capturadas no Terminal (<code className="text-amber-400">prints/</code>)
            </h2>
            <p className="text-sm tracking-[0.01em] text-slate-300">
              Clique em qualquer captura para ampliar no modal Lightbox e inspecionar a execução no
              Hermes CLI.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {EVIDENCE_PRINTS.map((item) => {
              const isBroken = Boolean(brokenImages[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxPrint(item)}
                  className="group rounded-xl border border-slate-800 bg-[#111720] overflow-hidden text-left hover:border-amber-500/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                >
                  <div className="relative aspect-video w-full overflow-hidden border-b border-slate-800 bg-[#06090D]">
                    {!isBroken ? (
                      <img
                        src={`/${item.src}`}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between p-4 font-mono text-xs">
                        <div className="flex items-center justify-between text-slate-400">
                          <span>{item.src}</span>
                          <Terminal className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                        </div>
                        <div className="space-y-1 text-slate-200">
                          {item.terminalPreview.map((line) => (
                            <div key={line} className="truncate">
                              {line}
                            </div>
                          ))}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Prévia de terminal · Captura esperada em {item.src}
                        </div>
                      </div>
                    )}
                    <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-black/75 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                      <Maximize2 className="h-3 w-3" aria-hidden="true" />
                      <span>Ampliar</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-1.5">
                    <div className="font-mono text-xs text-amber-400">{item.src}</div>
                    <h3 className="text-base font-semibold text-white">{item.title}</h3>
                    <p className="text-xs leading-relaxed text-slate-300">{item.caption}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Lightbox Modal */}
      {lightboxPrint && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPrint.title}
          onClick={() => setLightboxPrint(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-xl border border-slate-700 bg-[#0D1219] overflow-hidden"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
              <div>
                <div className="font-mono text-xs text-amber-400">{lightboxPrint.src}</div>
                <h3 className="text-base font-semibold text-white">{lightboxPrint.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPrint(null)}
                aria-label="Fechar modal"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-[#06090D] p-4">
              {!brokenImages[lightboxPrint.id] ? (
                <img
                  src={`/${lightboxPrint.src}`}
                  alt={lightboxPrint.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [lightboxPrint.id]: true }))
                  }
                  className="mx-auto max-h-[65vh] w-auto rounded-lg object-contain"
                />
              ) : (
                <div className="rounded-lg border border-slate-800 bg-[#090D12] p-6 font-mono text-xs leading-relaxed text-slate-200 space-y-2">
                  <div className="text-amber-400">
                    Captura local referenciada: {lightboxPrint.src}
                  </div>
                  {lightboxPrint.terminalPreview.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-slate-800 px-6 py-4 text-xs text-slate-300">
              {lightboxPrint.caption}
            </div>
          </div>
        </div>
      )}

      {/* 6. Rodapé Profissional */}
      <footer className="mt-12 border-t border-slate-800 bg-[#070A0E]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-medium text-slate-200">
            Israel Cassute (Zuba) | Segurança digital &amp; AI
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-300">
            <a
              href="https://www.linkedin.com/in/israel-cassute/"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>LinkedIn</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/Israzuba0023/dio-agent-cybersecurity-mentor"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>GitHub (dio-agent-cybersecurity-mentor)</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
