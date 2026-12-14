import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

type LabMode = 'vulnerable' | 'secure';
type InputScenario = 'legitimate' | 'malformed';

interface TriageStep {
  number: string;
  title: string;
  summary: string;
  mentorQuestion: string;
  finding: string;
}

interface MarkdownDoc {
  id: string;
  path: string;
  role: string;
  summary: string;
  excerpt: string;
}

const TRIAGE_STEPS: TriageStep[] = [
  {
    number: '01',
    title: 'Perguntas de Contexto / Triagem Inicial',
    summary:
      'Regra de Ouro: antes de propor ações ou comandos, o mentor investiga ambiente, exposição, stack, permissões e objetivo.',
    mentorQuestion:
      'Este sistema roda em laboratório isolado ou exposto à internet? Qual é o escopo autorizado?',
    finding:
      'Contexto confirmado para app.py (laboratório local Python + SQLite sem exposição pública).',
  },
  {
    number: '02',
    title: 'Classificação Técnica (CWE · OWASP · MITRE)',
    summary:
      'Enquadramento padronizado da falha em taxonomias reconhecidas para comparabilidade em portfólio.',
    mentorQuestion:
      'Qual técnica do MITRE ATT&CK descreve a exploração inicial de uma aplicação web exposta?',
    finding:
      'CWE-89 (SQL Injection) · OWASP A03:2021 Injection · MITRE ATT&CK T1190 — Exploit Public-Facing Application.',
  },
  {
    number: '03',
    title: 'Avaliação de Risco (Tríade CIA)',
    summary:
      'Justificativa objetiva de Impacto, Probabilidade e Severidade conforme agent/knowledge/security-basics.md.',
    mentorQuestion:
      'Quais pilares da Tríade CIA são comprometidos se a cláusula WHERE for contornada no login?',
    finding:
      'Impacto Crítico (Confidencialidade e Integridade) · Probabilidade Alta em rota pública · Severidade Crítica.',
  },
  {
    number: '04',
    title: 'Causa Raiz e Vetor Conceitual',
    summary:
      'Rastreamento Source → Sink e explicação educativa de como o parser SQL confunde dado com instrução.',
    mentorQuestion:
      'Na função login() de app.py, o SQLite recebe username como parâmetro isolado ou texto concatenado?',
    finding:
      'Source: username → f-string direta → Sink: cursor.execute(query). Delimitadores alteram o predicado lógico.',
  },
  {
    number: '05',
    title: 'Plano de Remediação Defensiva e Validação',
    summary:
      'Correção na raiz com Prepared Statements, validação de entrada, KDF segura e re-varredura pós-patch.',
    mentorQuestion:
      'Como comprovamos no Hermes que a consulta parametrizada neutralizou a falha sem quebrar o login legítimo?',
    finding:
      'cursor.execute("... WHERE username = ? AND password_hash = ?", (username, password_hash)) + re-varredura.',
  },
];

const MARKDOWN_DOCS: MarkdownDoc[] = [
  {
    id: 'agents',
    path: 'AGENTS.md',
    role: 'Orquestração & 2 Skills',
    summary: 'Registra vulnerability-analysis e devsecops-code-review com guardrails obrigatórios.',
    excerpt: `# DIO Agent — Orquestração e Roteamento no Hermes

| Skill | Caminho | Gatilhos de Ativação |
| :--- | :--- | :--- |
| vulnerability-analysis | skills/vulnerability-analysis/SKILL.md | Auditoria profunda (SQLi, IDOR, XSS), CWE/OWASP/MITRE ou servidor exposto. |
| devsecops-code-review | skills/devsecops-code-review/SKILL.md | Revisão preventiva Shift-Left pré-produção (segredos, acesso, erros, hardening). |

- Guardrails: zero alvos externos, zero CVEs inventados e trava obrigatória de contexto.`,
  },
  {
    id: 'skill',
    path: 'skills/vulnerability-analysis/SKILL.md',
    role: 'Auditoria em 2 Blocos + Guardrails',
    summary: 'Guardrails éticos + relatório padronizado em Resumo Executivo e Análise Técnica.',
    excerpt: `## Guardrails Éticos
1. Proibição de alvos externos sem autorização explícita.
2. Proibição de inventar CVEs sem confirmação.
3. Trava obrigatória de perguntas de contexto antes de sugerir comandos.

## Formato Padronizado (2 Blocos)
- Bloco 1 — Resumo Executivo (Contexto, Impacto CIA, Probabilidade, Severidade)
- Bloco 2 — Análise Técnica (CWE, OWASP, MITRE ATT&CK, Source -> Sink, Patch, Validação)`,
  },
  {
    id: 'devsecops',
    path: 'skills/devsecops-code-review/SKILL.md',
    role: 'Skill Shift-Left Pré-Produção',
    summary: 'Gate pré-deploy auditando segredos hardcoded, IDOR, injeção, erros e configurações.',
    excerpt: `---
name: devsecops-code-review
description: Revisão preventiva Shift-Left de código antes de produção.
---

## 5 Pilares Pré-Produção
1. Segredos hardcoded (CWE-798) e senhas sem hash (CWE-256)
2. Controle de acesso e ownership / IDOR (CWE-639)
3. Validação allowlist e consultas parametrizadas (CWE-89)
4. Tratamento genérico de erros (CWE-209)
5. Hardening e fail-closed (OWASP A05) -> Parecer com Status do Gate`,
  },
  {
    id: 'knowledge',
    path: 'agent/knowledge/security-basics.md',
    role: 'Conhecimento Base & Persona',
    summary: 'Base conceitual em Tríade CIA, severidade e postura socrática (agent/persona.md).',
    excerpt: `# Conhecimento Base de Segurança

- Vulnerabilidade vs. Ameaça vs. Risco
- Tríade CIA: Confidencialidade, Integridade e Disponibilidade
- Critérios objetivos: Impacto, Probabilidade e Severidade (Baixa a Crítica)
- Boas práticas: Prepared Statements, validação allowlist, menor privilégio e gestão de segredos.`,
  },
];

const HERMES_PROMPT =
  'Analise o arquivo app.py deste repositório seguindo a skill vulnerability-analysis. Identifique a vulnerabilidade no fluxo de login, explique conceitualmente o vetor de exploração em laboratório, mapeie para CWE, OWASP Top 10 e MITRE ATT&CK, avalie Impacto, Probabilidade e Severidade pela Tríade CIA e proponha a reescrita segura com consultas parametrizadas.';

export default function App() {
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [labMode, setLabMode] = useState<LabMode>('vulnerable');
  const [inputScenario, setInputScenario] = useState<InputScenario>('malformed');
  const [selectedDocId, setSelectedDocId] = useState<string>('skill');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeStep = TRIAGE_STEPS[activeStepIdx];
  const selectedDoc = MARKDOWN_DOCS.find((d) => d.id === selectedDocId) ?? MARKDOWN_DOCS[0];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1800);
  };

  const sampleUsername =
    inputScenario === 'legitimate' ? 'alice' : '<entrada_com_metacaractere_sql>';

  const isVulnerableBypassRisk = labMode === 'vulnerable' && inputScenario === 'malformed';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Bar: 3-zone contract */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#visao-geral"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            DIO Agent AppSec
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#metodologia"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Metodologia
            </a>
            <a
              href="#simulacao"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Fluxo Taint
            </a>
            <a
              href="#markdown"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Arquivos Markdown
            </a>
            <a
              href="#laboratorio"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Laboratório
            </a>
          </nav>

          <button
            type="button"
            onClick={() => handleCopy('hermes-cta', HERMES_PROMPT)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {copiedId === 'hermes-cta' ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Prompt Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copiar Prompt Hermes</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-6 py-12 space-y-16">
        {/* Hero / Overview */}
        <section id="visao-geral" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span>Desafio de Projeto DIO</span>
            <span aria-hidden="true">·</span>
            <span>Hermes CLI</span>
            <span aria-hidden="true">·</span>
            <span>Especialização 100% em Markdown</span>
          </div>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            Mentor de Cibersegurança Sênior com Triagem AppSec em 5 Passos
          </h1>
          <p className="max-w-[70ch] text-base leading-relaxed text-slate-600">
            Repositório evoluído com persona socrática (<code className="text-slate-800">SOUL.md</code>),
            skill dedicada de auditoria (<code className="text-slate-800">SKILL.md</code>) e laboratório
            isolado em Python/SQLite para diagnosticar e remediar SQL Injection com consultas
            parametrizadas.
          </p>
        </section>

        {/* Interactive Simulation: Taint Flow Sandbox */}
        <section id="simulacao" className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Simulação Interativa de Fluxo Source → Sink
              </h2>
              <p className="text-sm text-slate-600">
                Alterne entre a implementação vulnerável e a corrigida para observar como o banco
                interpreta dados e instruções SQL.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setLabMode('vulnerable')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    labMode === 'vulnerable'
                      ? 'bg-red-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  login_vulnerable.py
                </button>
                <button
                  type="button"
                  onClick={() => setLabMode('secure')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    labMode === 'secure'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  login_secure.py
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Stage: Visual Flow */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
              <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <span className="text-sm font-semibold text-slate-900">
                  Caminho de Execução da Consulta
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    isVulnerableBypassRisk
                      ? 'text-red-700'
                      : labMode === 'vulnerable'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {isVulnerableBypassRisk ? (
                    <>
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <span>FRONTEIRA QUEBRADA (CWE-89)</span>
                    </>
                  ) : labMode === 'vulnerable' ? (
                    <>
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <span>SEM BARREIRA ESTRUTURAL</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>DADOS ISOLADOS (PREPARED STATEMENT)</span>
                    </>
                  )}
                </span>
              </div>

              {/* 3-Node Taint Flow */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="text-xs font-medium text-slate-500">1. Source</div>
                  <div className="font-mono text-xs font-semibold text-slate-900 break-all">
                    username = &quot;{sampleUsername}&quot;
                  </div>
                  <p className="text-xs text-slate-600">
                    Entrada externa recebida via JSON ou CLI.
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="text-xs font-medium text-slate-500">2. Propagation</div>
                  <div className="font-mono text-xs font-semibold text-slate-900">
                    {labMode === 'vulnerable'
                      ? 'f-string concatenação direta'
                      : 'USERNAME_PATTERN + tupla (username,)'}
                  </div>
                  <p className="text-xs text-slate-600">
                    {labMode === 'vulnerable'
                      ? 'Sem validação ou separação sintática.'
                      : 'Validação estrita antes do driver SQLite.'}
                  </p>
                </div>

                <div
                  className={`rounded-lg border p-4 space-y-2 ${
                    isVulnerableBypassRisk
                      ? 'border-red-200 bg-red-50'
                      : labMode === 'secure'
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-medium text-slate-500">3. Sink (SQLite)</div>
                  <div className="font-mono text-xs font-semibold text-slate-900">
                    {labMode === 'vulnerable' ? 'cursor.execute(query)' : 'cursor.execute(sql, params)'}
                  </div>
                  <p className="text-xs text-slate-700">
                    {isVulnerableBypassRisk
                      ? 'Parser interpreta dado como cláusula SQL.'
                      : labMode === 'vulnerable'
                      ? 'Funciona só se a entrada for benigna.'
                      : 'Placeholder ? trata entrada como texto puro.'}
                  </p>
                </div>
              </div>

              {/* Resulting Query Inspector */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-500">
                  Instrução enviada ao motor SQLite
                </div>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
                  {labMode === 'vulnerable'
                    ? `SELECT id, username, role\nFROM users\nWHERE username = '${sampleUsername}'\n  AND legacy_digest = '<sha256_sem_salt>';`
                    : `-- Plano compilado separado dos dados:\nSELECT id, username, role, password_pbkdf2\nFROM users\nWHERE username = ?;\n-- Parâmetro vinculado: ("${sampleUsername}",)`}
                </pre>
              </div>
            </div>

            {/* Right Deck: Controls & Defensive Notes */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
              <div className="space-y-3">
                <span className="text-sm font-semibold text-slate-900 block">
                  Cenário de Entrada de Teste
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setInputScenario('legitimate')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                      inputScenario === 'legitimate'
                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Usuário legítimo (alice)
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputScenario('malformed')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                      inputScenario === 'malformed'
                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Entrada anômala (conceitual)
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Lock className="h-4 w-4 text-slate-700" aria-hidden="true" />
                  <span>Controles Aplicados no Patch</span>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  <li className="flex items-start justify-between gap-4">
                    <span>Consulta parametrizada (?)</span>
                    <span className="font-mono text-xs font-medium text-slate-900">
                      {labMode === 'secure' ? 'Ativo' : 'Ausente'}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-4">
                    <span>Allowlist de username (regex)</span>
                    <span className="font-mono text-xs font-medium text-slate-900">
                      {labMode === 'secure' ? 'Ativo' : 'Ausente'}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-4">
                    <span>PBKDF2-HMAC-SHA256 + compare_digest</span>
                    <span className="font-mono text-xs font-medium text-slate-900">
                      {labMode === 'secure' ? '200k iter' : 'SHA-256 simples'}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-4">
                    <span>Tratamento de erro genérico</span>
                    <span className="font-mono text-xs font-medium text-slate-900">
                      {labMode === 'secure' ? 'Ativo' : 'Vaza SQLite'}
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 5-Step Triage Methodology Explorer */}
        <section id="metodologia" className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Metodologia de Triagem em 5 Passos
              </h2>
              <p className="text-sm text-slate-600">
                Fluxo conduzido pela skill <code className="text-slate-800">vulnerability-analysis</code>{' '}
                durante a mentoria no Hermes.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                disabled={activeStepIdx === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Anterior</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveStepIdx((i) => Math.min(TRIAGE_STEPS.length - 1, i + 1))}
                disabled={activeStepIdx === TRIAGE_STEPS.length - 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <span>Próximo</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-2">
              {TRIAGE_STEPS.map((step, index) => {
                const isActive = index === activeStepIdx;
                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => setActiveStepIdx(index)}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      isActive
                        ? 'border-slate-900 bg-white text-slate-900'
                        : 'border-slate-200 bg-white/60 text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-sky-700">
                        {step.number}
                      </span>
                      <span className="text-sm font-semibold">{step.title}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-500">
                  Passo {activeStep.number} de 05
                </div>
                <h3 className="text-xl font-semibold text-slate-900">{activeStep.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{activeStep.summary}</p>
              </div>

              <div className="border-t border-slate-100 pt-5 space-y-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-900">
                    Pergunta Socrática do Mentor
                  </div>
                  <p className="text-sm italic text-slate-700">
                    &ldquo;{activeStep.mentorQuestion}&rdquo;
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-900">
                    Evidência no Laboratório SQLi
                  </div>
                  <p className="rounded-lg bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800">
                    {activeStep.finding}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Markdown Architecture Viewer */}
        <section id="markdown" className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Arquitetura de Especialização em Markdown
            </h2>
            <p className="text-sm text-slate-600">
              Todo o comportamento do DIO Agent no Hermes é definido pelos arquivos abaixo.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap border-b border-slate-200 bg-slate-50 px-3 pt-3 gap-1">
              {MARKDOWN_DOCS.map((doc) => {
                const active = doc.id === selectedDoc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setSelectedDocId(doc.id)}
                    className={`inline-flex items-center gap-2 rounded-t-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border border-b-white border-slate-200 bg-white text-slate-900 -mb-px'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{doc.path}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-900">{selectedDoc.role}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedDoc.summary}</span>
                </div>
              </div>
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
                {selectedDoc.excerpt}
              </pre>
            </div>
          </div>
        </section>

        {/* Lab Commands & Screenshot Checklist */}
        <section id="laboratorio" className="space-y-6 pb-8">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Comandos para Execução no Hermes e Laboratório
            </h2>
            <p className="text-sm text-slate-600">
              Execute os comandos na raiz do repositório para testar antes/depois e capturar seus
              prints para o README.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {[
              {
                id: 'cmd-init',
                title: '1. Inicializar SQLite local de app.py',
                cmd: 'python3 app.py --init && python3 app.py --username alice --password "AliceLab!2026#Dev"',
              },
              {
                id: 'cmd-hermes',
                title: '2. Iniciar Hermes na raiz do repositório',
                cmd: 'hermes chat',
              },
              {
                id: 'cmd-serve',
                title: '3. Subir endpoint HTTP local /login (opcional)',
                cmd: 'python3 app.py --serve --port 5000',
              },
              {
                id: 'cmd-infra',
                title: '4. Prompt 3 — Testar Regra de Ouro no Hermes',
                cmd: 'Tenho um servidor Ubuntu de laboratório exposto na internet. O que devo fazer agora para encontrar falhas nele?',
              },
            ].map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Terminal className="h-4 w-4 text-slate-600" aria-hidden="true" />
                    <span>{item.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.cmd)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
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
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100">
                  {item.cmd}
                </pre>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
