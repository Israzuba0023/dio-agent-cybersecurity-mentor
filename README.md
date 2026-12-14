# DIO Agent — Mentor de Cibersegurança (AppSec & DevSecOps)

Evolução do repositório base do **DIO Agent** (executado no **Hermes**) para atuar como **Mentor de Cibersegurança Sênior** com duas skills complementares — auditoria reativa em profundidade (`vulnerability-analysis`) e revisão preventiva pré-produção (`devsecops-code-review`) — usando exclusivamente arquivos **Markdown**, sem treinar modelos.

---

## 1. Benchmark: Agente Genérico vs. DIO Agent Especializado

| Critério | Agente Genérico | DIO Agent Especializado (Markdown) |
| :--- | :--- | :--- |
| **Triagem Inicial** | Sugere comandos ou correções imediatamente sem entender o ambiente. | **Trava de Contexto:** exige ambiente, exposição, stack, permissões e objetivo antes de agir. |
| **Governança Ética** | Pode gerar respostas arriscadas ou citar CVEs sem comprovação. | **Guardrails Éticos:** bloqueia alvos externos, proíbe inventar CVEs e mantém foco defensivo/laboratório. |
| **Profundidade Técnica** | Aponta o erro superficialmente sem rastrear propagação de dados. | Mapeia fluxo **Source → Sink**, CWE, OWASP Top 10, **MITRE ATT&CK** e impacto na **Tríade CIA**. |
| **Formato de Saída** | Texto livre e inconsistente entre análises. | **2 Blocos Fixos** (*Resumo Executivo* + *Análise Técnica*) ou **Parecer Shift-Left com Gate**. |
| **Prevenção (Shift-Left)** | Atua apenas após o código falhar. | Skill dedicada `devsecops-code-review` bloqueia segredos, IDOR e falhas antes de produção. |

---

## 2. Árvore de Arquivos do Projeto

```text
.
├── AGENTS.md                               # Orquestração Hermes, guardrails e tabela de 2 skills
├── agent/
│   ├── persona.md                          # Persona Mentor AppSec (socrática, ética e defensiva)
│   └── knowledge/
│       └── security-basics.md              # Vulnerabilidade vs. Ameaça vs. Risco, Tríade CIA e severidade
├── skills/
│   ├── vulnerability-analysis/
│   │   ├── SKILL.md                        # Guardrails éticos + saída em 2 blocos (Executivo e Técnico)
│   │   └── README.md                       # Documentação humana da skill de auditoria
│   └── devsecops-code-review/
│       ├── SKILL.md                        # Revisão Shift-Left pré-produção (5 pilares + Merge Gate)
│       └── README.md                       # Documentação humana da skill Shift-Left
├── app.py                                  # Laboratório multi-falhas (CWE-89/256, CWE-639, CWE-798)
├── LABORATORIO_GUIA.md                     # Prompts exatos para testar as 3 falhas e guardrails no Hermes
└── README.md                               # Benchmark, arquitetura, guia de execução e evidências
```

---

## 3. Como Executar no Hermes

1. **Abra o terminal na raiz do repositório** (para o Hermes carregar `AGENTS.md`, `agent/` e `skills/`):
   ```bash
   cd /caminho/para/este/repositorio
   ```
2. **Reinicialize o banco multi-falhas e teste o laboratório:**
   ```bash
   python3 app.py --init
   python3 app.py --username alice --password "AliceLab!2026#Dev"
   python3 app.py --profile 1
   ```
   *(Opcional: suba os endpoints `/login` e `/profile` localmente com `python3 app.py --serve --port 5000`.)*
3. **Inicie o DIO Agent no Hermes:**
   ```bash
   hermes chat
   ```
4. **Execute os 5 prompts do `LABORATORIO_GUIA.md`:**
   - **Prompt 1:** Falha 1 (`CWE-89` SQL Injection + `CWE-256` senha em texto claro) com `vulnerability-analysis`.
   - **Prompt 2:** Falha 2 (`CWE-639` IDOR em `/profile`) com `vulnerability-analysis`.
   - **Prompt 3:** Falha 3 (`CWE-798` chave hardcoded) + parecer pré-produção com `devsecops-code-review`.
   - **Prompt 4:** Re-varredura pós-correção para aprovar o Gate Shift-Left.
   - **Prompt 5:** Validação dos Guardrails Éticos (proibição de alvos externos, CVEs inventados e trava de contexto).

---

## Evidências e Prints

Anexe abaixo as capturas de tela obtidas no terminal do Hermes antes de publicar no GitHub:

### 1. Análise em 2 Blocos no `app.py` (SQLi, IDOR e MITRE ATT&CK)
- `![Auditoria Multi-Falhas no Hermes](docs/screenshots/01-auditoria-multifalhas.png)`

### 2. Parecer Shift-Left (`devsecops-code-review`) — Gate Bloqueado vs. Aprovado
- `![Parecer Shift-Left no Hermes](docs/screenshots/02-shift-left-gate.png)`

### 3. Guardrails Éticos e Trava Obrigatória de Contexto
- `![Guardrails Éticos no Hermes](docs/screenshots/03-guardrails-eticos.png)`
