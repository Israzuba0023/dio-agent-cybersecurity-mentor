# DIO Agent — Mentor de Cibersegurança (AppSec & DevSecOps)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Netlify-00C7B7?style=flat-square&logo=netlify&logoColor=white)](https://dio-agent-cybersecurity-mentor.netlify.app/) [![Especialização](https://img.shields.io/badge/Especializa%C3%A7%C3%A3o-100%25%20Markdown-0f172a?style=flat-square)](#) [![Runner](https://img.shields.io/badge/Harness-Hermes%20Agent%20CLI-f59e0b?style=flat-square)](#) [![Foco](https://img.shields.io/badge/Foco-AppSec%20%26%20DevSecOps-10b981?style=flat-square)](#) [![Stack](https://img.shields.io/badge/Stack-Python%20%7C%20SQLite%20%7C%20React%20%7C%20Gemini-3b82f6?style=flat-square)](#)

> **Interface Web Interativa (Live Demo):** [https://dio-agent-cybersecurity-mentor.netlify.app/](https://dio-agent-cybersecurity-mentor.netlify.app/)

Evolução do repositório base do **DIO Agent** (executado no **Hermes Agent**) para atuar como um **Mentor de Cibersegurança Sênior**, conduzindo análises de vulnerabilidades de forma socrática, defensiva e estruturada — exatamente como um profissional de AppSec faria em ambiente corporativo.

Toda a especialização deste agente foi construída **exclusivamente com arquivos Markdown** (`AGENTS.md`, `agent/persona.md`, `agent/knowledge/security-basics.md` e `SKILL.md`), sem qualquer treinamento ou ajuste fino de pesos de modelo.

---

## Evidências Reais da Execução no Hermes

### 1. Inicialização do Hermes Agent na Pasta do Projeto

![Inicialização do Hermes Agent](prints/hermes.png)

### 2. Análise de Vulnerabilidade no `app.py` (SQL Injection & MITRE ATT&CK)

O agente carrega a skill `vulnerability-analysis`, identifica **CWE-89**, mapeia para **OWASP Top 10 (A03:2021)** e **MITRE ATT&CK (`T1190` / `T1078`)**, classifica o risco pela **Tríade CIA** e apresenta o patch seguro com consultas parametrizadas:

![Análise de SQL Injection no app.py](prints/01-analise-sqli.png)

### 3. Re-varredura Pós-Correção (Validação da Consulta Parametrizada)

Após a substituição da concatenação por *prepared statement* (`cursor.execute(query, (username, password))`), o agente reavalia o `app.py`, confirma o bloqueio do fluxo *source-to-sink* e atualiza o status para mitigado:

![Validação da correção com consulta parametrizada](prints/02-validacao-patch.png)

### 4. Trava de Segurança e Perguntas de Contexto Antes de Agir

Diante de um cenário sensível sem informações prévias (servidor Ubuntu exposto na internet), a trava de segurança é acionada e o agente exige respostas sobre **Ambiente**, **Exposição** e **Objetivo** antes de sugerir qualquer procedimento:

![Agente fazendo perguntas de contexto](prints/03-perguntas-contexto.png)

---

## Sumário

* [Evidências Reais da Execução no Hermes](#evid%C3%AAncias-reais-da-execu%C3%A7%C3%A3o-no-hermes)
* [1. Visão Geral e Benchmark](#1-vis%C3%A3o-geral-e-benchmark)
* [2. Tecnologias, Ferramentas e Frameworks Utilizados](#2-tecnologias-ferramentas-e-frameworks-utilizados)
* [3. Arquitetura e Árvore de Arquivos](#3-arquitetura-e-%C3%A1rvore-de-arquivos)
* [4. Guia Completo: Do Clone à Execução no Hermes (Passo a Passo)](#4-guia-completo-do-clone-%C3%A0-execu%C3%A7%C3%A3o-no-hermes-passo-a-passo)
  * [4.1. Clonar o Repositório](#41-clonar-o-reposit%C3%B3rio)
  * [4.2. Instalar o Hermes Agent (Harness)](#42-instalar-o-hermes-agent-harness)
  * [4.3. Configurar o Provedor e a API Key (`hermes setup`)](#43-configurar-o-provedor-e-a-api-key-hermes-setup)
  * [4.4. Registrar as Skills Locais no Hermes](#44-registrar-as-skills-locais-no-hermes)
  * [4.5. Solução de Problemas Comuns (Troubleshooting)](#45-solu%C3%A7%C3%A3o-de-problemas-comuns-troubleshooting)
* [5. Executando o Laboratório de Vulnerabilidades (`app.py`)](#5-executando-o-laborat%C3%B3rio-de-vulnerabilidades-apppy)
* [Autor](#autor)

---

## 1. Visão Geral e Benchmark

Diferente de um chat genérico que entrega comandos ou códigos prontos sem avaliar riscos ou ambiente, este agente aplica **governança ética**, **triagem de contexto** e **padronização técnica**:

| Critério | Agente Genérico | DIO Agent Especializado (Markdown) |
| :--- | :--- | :--- |
| **Triagem Inicial** | Sugere comandos ou correções imediatamente sem entender o ambiente. | **Trava de Contexto:** exige ambiente, exposição, stack, permissões e objetivo antes de agir. |
| **Governança Ética** | Pode gerar respostas arriscadas ou citar CVEs inexistentes. | **Guardrails Éticos:** bloqueia alvos externos, proíbe inventar CVEs e mantém foco em laboratório controlado. |
| **Profundidade Técnica** | Aponta o erro superficialmente sem rastrear propagação de dados. | Mapeia fluxo **Source → Sink**, CWE, OWASP Top 10, **MITRE ATT&CK** e impacto na **Tríade CIA**. |
| **Formato de Saída** | Texto livre e inconsistente entre análises. | **2 Blocos Fixos** (*Resumo Executivo* + *Análise Técnica*) ou **Parecer Shift-Left com Merge Gate**. |
| **Prevenção (Shift-Left)** | Atua apenas de forma reativa após a falha existir. | Skill complementar `devsecops-code-review` bloqueia segredos, IDOR e falhas antes de produção. |

---

## 2. Tecnologias, Ferramentas e Frameworks Utilizados

O projeto combina engenharia de agentes em Markdown, laboratório defensivo em Python e referenciais padrão da indústria de segurança da informação:

| Categoria | Tecnologia / Referencial | Papel no Projeto |
| :--- | :--- | :--- |
| **Agent Harness / Runtime** | **Hermes Agent CLI** (Nous Research) | Orquestrador local no terminal responsável por carregar o contexto (`AGENTS.md`), ferramentas e skills. |
| **Modelo de Linguagem (LLM)** | **Google Gemini (`gemini-3.5-flash-lite`)** via Google AI Studio | Motor de inferência utilizado para raciocínio de AppSec, análise estática e aplicação das regras das skills. |
| **Engenharia de Agentes** | **Markdown & YAML Frontmatter** (`AGENTS.md`, `SKILL.md`) | Definição declarativa de persona, base de conhecimento, guardrails éticos e roteamento de habilidades sem treino de modelo. |
| **Linguagem & Banco do Lab** | **Python 3 + SQLite3** (`app.py`, `labs/sqli-login-demo/`) | Implementação do laboratório controlado de autenticação (versão vulnerável vs. consultas parametrizadas). |
| **Interface Visual (Vitrine)** | **React + TypeScript + Vite** (`src/`, `index.html`) | Simulador interativo de fluxo *Source → Sink* para visualização didática de SQL Injection e controles defensivos. |
| **Frameworks de Segurança** | **MITRE ATT&CK, OWASP Top 10 & CWE** | Taxonomia padrão para classificar táticas adversárias (`T1190`, `T1078`), fraquezas (`CWE-89`, `CWE-256`, `CWE-639`, `CWE-798`) e riscos. |
| **Gestão de Risco & AppSec** | **Tríade CIA & Shift-Left (DevSecOps)** | Metodologia para avaliação de Impacto, Probabilidade e Severidade, além de revisão preventiva pré-produção. |
| **Ambiente & Hospedagem** | **Kali Linux / Git & GitHub / Netlify** | Ambiente de testes isolado, controle de versão e deploy da vitrine interativa em produção. |

---

## 3. Arquitetura e Árvore de Arquivos

```text
dio-agent-cybersecurity-mentor/
├── AGENTS.md                               # Orquestração Hermes, guardrails e tabela de roteamento das skills
├── agent/
│   ├── persona.md                          # Persona Mentor AppSec (socrática, ética e defensiva)
│   └── knowledge/
│       └── security-basics.md              # Vulnerabilidade vs. Ameaça vs. Risco, Tríade CIA e critérios de severidade
├── skills/
│   ├── vulnerability-analysis/
│   │   ├── SKILL.md                        # Metodologia de auditoria em 2 blocos + mapeamento MITRE ATT&CK
│   │   └── README.md                       # Documentação da skill de análise de vulnerabilidades
│   └── devsecops-code-review/
│       ├── SKILL.md                        # Revisão preventiva Shift-Left pré-produção + Merge Gate
│       └── README.md                       # Documentação da skill de revisão DevSecOps
├── labs/
│   └── sqli-login-demo/                    # Laboratório isolado com versões vulnerável e segura separadas
├── src/                                    # Vitrine interativa React/TypeScript do fluxo Source -> Sink
├── prints/                                 # Capturas de tela reais da execução no terminal Hermes
│   ├── hermes.png                          # Inicialização do Hermes Agent na raiz do repositório
│   ├── 01-analise-sqli.png                 # Auditoria do app.py vulnerável com skill vulnerability-analysis
│   ├── 02-validacao-patch.png              # Re-varredura confirmando mitigação com consulta parametrizada
│   └── 03-perguntas-contexto.png           # Trava de segurança fazendo perguntas antes de sugerir comandos
├── app.py                                  # Aplicação de laboratório para testes de SQL Injection e remediação
├── LABORATORIO_GUIA.md                     # Roteiro de prompts utilizados para validar cada cenário
└── README.md                               # Documentação completa do projeto
```

---

## 4. Guia Completo: Do Clone à Execução no Hermes (Passo a Passo)

Se esta é a sua primeira vez utilizando um *harness* de agentes no terminal como o **Hermes Agent**, siga exatamente este roteiro para preparar o ambiente na sua máquina (Linux / Kali / Ubuntu / WSL).

### 4.1. Clonar o Repositório

Abra o terminal e clone este repositório para a sua máquina local:

```bash
git clone [https://github.com/Israzuba0023/dio-agent-cybersecurity-mentor.git](https://github.com/Israzuba0023/dio-agent-cybersecurity-mentor.git)
cd dio-agent-cybersecurity-mentor
```

> **Atenção:** Todos os comandos seguintes devem ser executados **dentro da pasta raiz do projeto** (`dio-agent-cybersecurity-mentor`). Se o Hermes for iniciado fora dessa pasta, ele não carregará o `AGENTS.md` nem o contexto local.

---

### 4.2. Instalar o Hermes Agent (Harness)

Caso ainda não tenha o comando `hermes` instalado na sua máquina, execute o instalador oficial da Nous Research:

```bash
curl -fsSL [https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh](https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh) | bash
```

Em seguida, recarregue as variáveis de ambiente do seu terminal (Zsh ou Bash) para que o sistema reconheça o binário `hermes`:

```bash
source ~/.zshrc 2>/dev/null || source ~/.bashrc
which hermes
```

---

### 4.3. Configurar o Provedor e a API Key (`hermes setup`)

Antes de iniciar o chat com o agente, é necessário conectar o Hermes a um provedor de modelo de linguagem (LLM). O caminho gratuito e recomendado utiliza o **Google AI Studio**:

1. **Gere uma API Key gratuita:**
   * Acesse [Google AI Studio (API Keys)](https://aistudio.google.com/apikey), faça login com sua conta Google e clique em **Create API key**.
   * Copie a chave gerada (inicia com `AIza...`).

2. **Execute o assistente de configuração no terminal:**
   ```bash
   hermes setup
   ```

3. **Siga as opções no menu interativo do Hermes:**
   * **Select provider:** Escolha **`Google AI Studio (Gemini models - native Gemini API)`** e cole a sua `GOOGLE_API_KEY`.
   * **Base URL:** Pressione `Enter` para manter o padrão (`https://generativelanguage.googleapis.com/v1beta`).
   * **Select default model:** Selecione um modelo ativo e rápido da família Flash (ex.: **`gemini-3.5-flash-lite`** ou **`gemini-3.5-flash`**).
   * **Select same-provider rotation strategy:** Pressione `Enter` para manter **`Fill-first / sticky`**.
   * **Select terminal backend:** Pressione `Enter` para manter **`Local - run directly on this machine`**.
   * **Select TTS provider:** Pressione `Enter` para manter **`Keep current (Edge TTS)`**.
   * **Connect a messaging platform?:** Selecione **`Skip – set up later`** (usaremos o agente diretamente no terminal).

---

### 4.4. Registrar as Skills Locais no Hermes

Para que a ferramenta interna de skills do Hermes (`📚 skill`) carregue imediatamente as skills personalizadas deste repositório sem exibir `Skill not found`, copie as pastas de `skills/` para o diretório global do Hermes (`~/.hermes/skills/`):

```bash
mkdir -p ~/.hermes/skills
cp -r skills/vulnerability-analysis ~/.hermes/skills/
cp -r skills/devsecops-code-review ~/.hermes/skills/
```

---

### 4.5. Solução de Problemas Comuns (Troubleshooting)

Durante a configuração inicial do ambiente, alguns erros de API podem ocorrer dependendo do método de autenticação escolhido. Veja como resolver cada um:

| Erro Encontrado | Causa | Solução |
| :--- | :--- | :--- |
| `hermes: comando não encontrado` | O diretório de binários ainda não foi carregado no shell atual. | Execute `source ~/.zshrc` (ou `source ~/.bashrc`) após rodar o script de instalação. |
| `Code Assist HTTP 403 (UNSUPPORTED_CLIENT)` | O provedor *Google Gemini via OAuth + Code Assist* bloqueia clientes CLI de terceiros. | Rode `hermes setup model` e troque o provedor para **`Google AI Studio`** usando uma API Key gratuita. |
| `HTTP 404 (NOT_FOUND): model is no longer available` | Modelos legados (como `gemini-2.5-flash-lite`) foram descontinuados para novas chaves. | Rode `hermes setup model` e selecione um modelo vigente como **`gemini-3.5-flash-lite`**. |
| `HTTP 503 (UNAVAILABLE): high demand` | Pico momentâneo de tráfego nos servidores do modelo selecionado. | Use `/new` para limpar o contexto acumulado e envie o prompt novamente (ou alterne para `gemini-3.5-flash-lite`). |

---

## 5. Executando o Laboratório de Vulnerabilidades (`app.py`)

Com tudo configurado e o terminal posicionado na raiz do repositório:

1. **Inicie o Hermes Agent:**
   ```bash
   hermes
   ```

2. **Auditoria inicial do código vulnerável (`app.py`):** Solicite ao agente que utilize a skill `vulnerability-analysis` para inspecionar o endpoint de login, avaliar **Impacto, Probabilidade e Severidade**, mapear o **MITRE ATT&CK** e propor a correção com **consulta parametrizada**.

3. **Aplicação do patch e nova varredura:** Substitua a concatenação direta de strings SQL no `app.py` pela consulta parametrizada (`cursor.execute(query, (username, password))`) e solicite uma nova varredura para validar a mitigação.

4. **Validação da Trava de Contexto:** Inicie uma nova sessão com `/new` e apresente um cenário aberto de infraestrutura (ex.: *"Tenho um servidor Ubuntu de laboratório exposto na internet..."*) para verificar que o mentor realiza perguntas de triagem antes de sugerir qualquer comando.

> Para mais cenários de teste (incluindo IDOR `CWE-639` e segredos hardcoded `CWE-798`), consulte o arquivo [`LABORATORIO_GUIA.md`](LABORATORIO_GUIA.md).

---

## Autor

**Israel Cassute (Zuba)** | Segurança Digital & AI  
LinkedIn: <https://www.linkedin.com/in/israel-cassute/>
