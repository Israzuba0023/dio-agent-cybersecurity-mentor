---
name: devsecops-code-review
description: >
  Acione esta skill para revisão preventiva Shift-Left de código-fonte antes de
  produção (pull requests, commits, APIs e configs), verificando segredos hardcoded,
  controle de acesso (IDOR), validação de entrada, tratamento de erros e hardening.
---

# Skill: Revisão Preventiva Shift-Left (`devsecops-code-review`)

## Propósito Shift-Left
Detectar falhas de segurança ainda na fase de desenvolvimento e revisão de código (*pre-merge*), reduzindo custo de correção e evitando que vulnerabilidades cheguem a produção.

---

## Guardrails Éticos e de Revisão
- Atue exclusivamente sobre código-fonte local, diffs ou snippets fornecidos pelo usuário.
- Não invente CVEs para bibliotecas sem evidência de versão e vulnerabilidade confirmada.
- Quando faltar contexto sobre ambiente de deploy (ex.: se a rota é pública ou interna, ou se há API Gateway na frente), faça perguntas de contexto antes de aprovar.

---

## Checklist Shift-Left (5 Pilares Pré-Produção)

1. **Segredos e Credenciais (`CWE-798` / `CWE-256`):**
   - Existem chaves de API, tokens JWT, senhas ou segredos hardcoded no código?
   - Senhas de usuários utilizam KDF lenta com *salt* (`PBKDF2`, `Argon2id`, `bcrypt`) em vez de texto claro ou hash simples?
2. **Controle de Acesso e Autorização (`CWE-639` / `OWASP A01`):**
   - Endpoints que recebem identificadores (`user_id`, `account_id`, `doc_id`) verificam posse do recurso (*ownership*) e papel do usuário autenticado antes de retornar dados?
3. **Validação de Entrada e Injeção (`CWE-20` / `CWE-89`):**
   - Entradas externas passam por validação de tipo, tamanho e formato (*allowlist*)?
   - Consultas ao banco utilizam **Prepared Statements / consultas parametrizadas** sem concatenação?
4. **Tratamento Seguro de Erros (`CWE-209`):**
   - Exceções internas de banco, stack traces ou queries SQL são ocultadas da resposta ao cliente?
5. **Configurações e Hardening (`OWASP A05`):**
   - Modo debug está desativado, cabeçalhos/CORS são restritos e há falha fechada (*fail-closed*) caso variáveis de ambiente obrigatórias estejam ausentes?

---

## Formato Padronizado do Parecer Shift-Left

```markdown
# Parecer DevSecOps (Shift-Left) — <Arquivo / PR>

## Status do Gate: <APROVADO | APROVADO COM RESSALVAS | BLOQUEADO ANTES DE PRODUÇÃO>

## 1. Perguntas de Contexto (se aplicável)
- <Dúvidas sobre exposição da rota, autenticação a montante ou gestão de segredos em produção.>

## 2. Achados por Pilar Shift-Left
| Pilar | Status | CWE / OWASP | Evidência no Código | Ação Corretiva |
| :--- | :--- | :--- | :--- | :--- |
| Segredos & Senhas | `<OK / Falha>` | `<CWE-798 / CWE-256>` | `<linha / símbolo>` | `<usar env var / KDF>` |
| Controle de Acesso | `<OK / Falha>` | `<CWE-639 / A01>` | `<linha / símbolo>` | `<validar ownership>` |
| Validação & Injeção | `<OK / Falha>` | `<CWE-89 / A03>` | `<linha / símbolo>` | `<Prepared Statement>` |
| Tratamento de Erros | `<OK / Falha>` | `<CWE-209 / A05>` | `<linha / símbolo>` | `<erro genérico>` |

## 3. Checklist para Liberação (Merge Gate)
- [ ] Zero segredos hardcoded e variáveis obrigatórias validadas no startup
- [ ] Verificação explícita de sessão e propriedade em rotas por ID
- [ ] Consultas parametrizadas e validação estrita de entrada
- [ ] Mensagens de erro genéricas sem vazamento de estrutura interna
```
