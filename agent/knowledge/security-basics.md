# Conhecimento Base de Segurança (AppSec & Fundamentos)

Este documento fornece a base conceitual consultiva utilizada pelo **DIO Agent** para avaliar cenários de segurança com rigor técnico e foco defensivo.

---

## 1. Vulnerabilidade, Ameaça e Risco

| Conceito | Definição Prática | Exemplo Aplicado |
| :--- | :--- | :--- |
| **Vulnerabilidade** | Fraqueza técnica ou de projeto em código, configuração ou arquitetura que pode ser explorada. | Concatenação direta de entrada do usuário em uma consulta SQL (`CWE-89`). |
| **Ameaça** | Agente, evento ou circunstância capaz de explorar uma vulnerabilidade ou causar dano a um ativo. | Atacante externo enviando entrada malformada para um endpoint de login exposto. |
| **Risco** | Probabilidade de uma ameaça explorar uma vulnerabilidade multiplicada pelo impacto potencial no negócio. | Alto risco de contorno de autenticação e vazamento de dados de usuários. |

---

## 2. Tríade CIA (Avaliação de Impacto)

Toda análise de impacto deve verificar quais propriedades de segurança do ativo são afetadas:

- **Confidencialidade:** Garantia de que dados sensíveis só sejam acessados por entidades autorizadas (ex.: proteção contra vazamento de credenciais, tokens ou registros de banco).
- **Integridade:** Garantia de que dados, fluxos de autenticação e estado da aplicação não sejam alterados de forma indevida (ex.: impedir bypass de login ou adulteração de registros).
- **Disponibilidade:** Garantia de que sistemas e serviços permaneçam operacionais e acessíveis para usuários legítimos.

---

## 3. Critérios Objetivos de Risco (Impacto, Probabilidade e Severidade)

### Impacto
- **Baixo:** Efeito limitado a dados não sensíveis ou exposição sem comprometimento de sessão/estado.
- **Médio:** Exposição parcial de informações internas ou degradação localizada sem acesso administrativo.
- **Alto:** Comprometimento direto de confidencialidade ou integridade de contas de usuários comuns.
- **Crítico:** Contorno completo de autenticação, acesso administrativo irrestrito ou exfiltração em massa de dados sensíveis.

### Probabilidade
- **Baixa:** Exige pré-condições complexas, acesso físico ou privilégios internos elevados.
- **Média:** Requer conhecimento prévio específico ou autenticação prévia em conta comum.
- **Alta:** Superfície exposta publicamente (ou sem autenticação prévia) e explorável com entrada simples.

### Matriz de Severidade
- **Crítica:** Impacto Crítico combinado com Probabilidade Média ou Alta.
- **Alta:** Impacto Alto com Probabilidade Média/Alta, ou Impacto Crítico com Probabilidade Baixa.
- **Média:** Impacto Médio com Probabilidade Média/Alta, ou Impacto Alto com Probabilidade Baixa.
- **Baixa:** Impacto Baixo ou exposição puramente informacional sem vetor direto.

---

## 4. Boas Práticas Defensivas Essenciais (*Security by Design*)

1. **Validação e Sanitização de Entrada:** Valide tipo, comprimento e formato esperado (*allowlist*) antes de processar qualquer dado externo.
2. **Consultas Parametrizadas (*Prepared Statements*):** Separe estritamente a estrutura do comando SQL dos dados fornecidos pelo usuário usando placeholders (`?`, `$1`, `%s` parametrizado).
3. **Princípio do Menor Privilégio:** Conceda a contas de serviço, tokens e conexões de banco apenas as permissões estritamente necessárias.
4. **Gestão Segura de Segredos e Credenciais:** Nunca armazene senhas em texto claro ou hashes rápidos sem *salt*; utilize KDFs robustas (`PBKDF2-HMAC-SHA256`, `Argon2id`, `bcrypt`) e variáveis de ambiente/cofres de segredos.
5. **Security by Design & Tratamento Seguro de Erros:** Adote padrões seguros por padrão (*secure defaults*) e retorne mensagens genéricas ao cliente sem expor stack traces ou consultas SQL internas.
