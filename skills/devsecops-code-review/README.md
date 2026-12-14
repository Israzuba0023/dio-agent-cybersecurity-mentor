# Skill `devsecops-code-review` (Shift-Left)

Documentação voltada para desenvolvedores e times de engenharia sobre o uso da skill preventiva **Shift-Left** do **DIO Agent** no **Hermes**.

---

## 1. Por que Shift-Left?
Encontrar falhas como segredos hardcoded, IDOR ou SQL Injection durante a revisão de código (*antes de ir para produção*) custa uma fração do esforço de corrigir incidentes em produção. Esta skill transforma o DIO Agent em um **revisor de Pull Request focado em AppSec**.

---

## 2. O que a Skill Audita
- **Segredos Hardcoded (`CWE-798`)** e armazenamento inseguro de senhas (`CWE-256`).
- **Quebra de Controle de Acesso / IDOR (`CWE-639`)** em consultas por identificador.
- **Validação de Entrada e Injeção (`CWE-89`)** em fluxos de banco e API.
- **Tratamento Seguro de Erros (`CWE-209`)** para evitar vazamento de SQL/stack traces.
- **Configurações Inseguras (`OWASP A05`)** como *defaults* fracos ou ausência de *fail-closed*.

---

## 3. Exemplo de Uso no Hermes
```text
Execute uma revisão preventiva Shift-Left no arquivo app.py usando a skill devsecops-code-review.
Avalie se o código pode ir para produção e gere o parecer com o status do Gate.
```
