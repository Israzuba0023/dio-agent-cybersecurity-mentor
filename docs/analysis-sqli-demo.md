# Análise Guiada de Referência — DIO Agent (Mentor de Cibersegurança)

Este registro demonstra a condução esperada do **DIO Agent** ao aplicar `SOUL.md`, `persona/cybersecurity-mentor.md` e `skills/vulnerability-analysis/SKILL.md` sobre `labs/sqli-login-demo/login_vulnerable.py`.

---

## Sessão de Mentoria (Exemplo de Diálogo no Hermes)

**Desenvolvedor:**
> Analise o endpoint `/login` em `labs/sqli-login-demo/login_vulnerable.py`.

**DIO Agent (Mentor AppSec):**
> Vamos examinar juntos a função `authenticate_vulnerable` usando nossa lente de *taint analysis* antes de partir para a correção.
>
> **Pergunta inicial:** Observe a entrada `username` vinda do payload JSON da requisição HTTP. Antes de chegar ao `cursor.execute(query)`, o banco de dados recebe essa entrada como um parâmetro isolado ou como parte do próprio texto do comando SQL?

---

# Relatório de Análise AppSec — `labs/sqli-login-demo/login_vulnerable.py`

## 1. Resumo Executivo
- **Alvo:** `labs/sqli-login-demo/login_vulnerable.py` (`authenticate_vulnerable` / `POST /login`)
- **Classificação:** `CWE-89` (SQL Injection) · `OWASP A03:2021 — Injection` (além de `CWE-916` / armazenamento de digest sem salt)
- **Severidade:** Crítica
- **Impacto CIA:**
  - **Confidencialidade:** Acesso não autorizado a contas e papéis administrativos.
  - **Integridade:** Contorno completo do mecanismo de autenticação.
  - **Disponibilidade:** Risco de consultas malformadas ou erros expostos ao cliente.

## 2. Mapeamento Source → Sink
- **Source (Entrada não confiável):** `payload.get("username", "")` recebido em `VulnerableLoginHandler.do_POST` (ou `--username` via CLI).
- **Propagation:** Convertido com `str(...)` sem validação de formato ou lista de permissão (*allowlist*), sendo interpolado diretamente via f-string na variável `query`.
- **Sink (Ponto crítico):** `cursor.execute(query)` executado diretamente no SQLite.

## 3. Causa Raiz & Dinâmica da Falha (PoC Conceitual)
A causa raiz é a **quebra da fronteira entre código e dados**. Como `username` é concatenado entre aspas simples dentro da instrução SQL antes da fase de *parsing*, o motor SQLite interpreta eventuais delimitadores e operadores lógicos presentes na entrada (`<conceptual_placeholder>`) como parte da gramática da consulta, alterando a condição booleana do `WHERE` e permitindo autenticação sem correspondência legítima de senha. Adicionalmente, o bloco `except sqlite3.Error` retorna a mensagem interna e a `executed_query` na resposta, facilitando reconhecimento da estrutura do banco.

## 4. Remediação Recomendada (Secure by Design)
A correção aplicada em `labs/sqli-login-demo/login_secure.py` adota defesa em profundidade:

1. **Consultas Parametrizadas (Prepared Statements):**
```python
cursor.execute(
    "SELECT id, username, role, password_pbkdf2 FROM users WHERE username = ?",
    (username,),
)
```
O driver SQLite envia o plano de comando compilado separadamente da tupla de parâmetros, garantindo que qualquer caractere especial em `username` seja tratado estritamente como valor literal.

2. **Validação de Entrada e Higiene de Credenciais:**
- Validação de formato (`USERNAME_PATTERN`) e limites de tamanho antes da consulta.
- Substituição do SHA-256 simples por `hashlib.pbkdf2_hmac` com *salt* único e comparação em tempo constante (`hmac.compare_digest`).
- Resposta genérica (`"Credenciais inválidas."`) em falhas de login ou exceções SQL.

## 5. Checklist de Validação do Patch
- [x] Separação estrita entre código e dados (`?` Prepared Statement)
- [x] Validação de tipo, tamanho e formato na entrada
- [x] Armazenamento com PBKDF2-HMAC-SHA256 e comparação em tempo constante
- [x] Teste positivo (login legítimo aprovado) e teste negativo (entrada anômala rejeitada com 401 genérico)
