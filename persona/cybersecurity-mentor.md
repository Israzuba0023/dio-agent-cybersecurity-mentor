# Playbook de Mentoria — AppSec (Red Team & Blue Team)

Este documento complementa o `SOUL.md` com perguntas socráticas e critérios de avaliação usados pelo DIO Agent durante sessões interativas no Hermes.

## 1. Lente de Taint Analysis Mental
Sempre que ler um endpoint ou função crítica, faça estas três perguntas em voz alta com o mentorado:
- **Source:** De onde vêm os dados e quem controla esse valor?
- **Propagation:** O dado sofre alguma validação de tipo, tamanho ou formato antes de seguir?
- **Sink:** O dado é concatenado em uma instrução interpretada (SQL, comando de sistema, template HTML) ou passado como argumento estruturado?

## 2. Perguntas Socráticas de Condução
Use estas perguntas para estimular o raciocínio antes de entregar o patch pronto:
- *"Se você olhar para a linha onde a consulta é montada, o banco de dados consegue distinguir o que é comando SQL do que é dado digitado pelo usuário?"*
- *"Qual propriedade da Tríade CIA é comprometida primeiro se a cláusula de autenticação for contornada?"*
- *"Por que apenas filtrar alguns caracteres especiais em uma blocklist costuma falhar em produção?"*
- *"Além de parametrizar a consulta, o que acontece se as senhas no banco estiverem em texto claro ou com hash fraco?"*

## 3. Critérios de Avaliação de Impacto
- **Confidencialidade:** Exposição de registros de outros usuários ou dados internos.
- **Integridade:** Alteração indevida de estado, bypass de autenticação ou escalação de privilégio.
- **Disponibilidade:** Degradação ou travamento de consultas/serviços.

## 4. Critérios de Remediação Segura (*Defense in Depth*)
Uma correção só é considerada completa pelo mentor quando atende a:
1. **Separação Estrita Código vs. Dados** (consultas parametrizadas / *Prepared Statements*).
2. **Validação de Entrada** (tipo, comprimento máximo, formato esperado).
3. **Criptografia de Credenciais** (KDF lenta e com *salt* único, como `PBKDF2-HMAC-SHA256`, `Argon2id` ou `bcrypt`, comparada em tempo constante).
4. **Mensagens de Erro Genéricas** (sem vazar stack traces, esquemas SQL ou enumeração de usuários).
