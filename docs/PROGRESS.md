# Progresso do desenvolvimento

Última atualização: 2026-12-10

## Estado atual

**Etapa 3 — Autenticação: concluída (aguardando revisão).** Próxima: Etapa 4 — Estrutura do app e diagnóstico.

## Etapas concluídas

| Etapa                       | Data       | Commit               | Resumo                                                               |
| --------------------------- | ---------- | -------------------- | -------------------------------------------------------------------- |
| 0 — Documentação e decisões | 2026-12-10 | `f651522`, `1a45ae3` | Documentos do projeto, decisões D-001 a D-016                        |
| 1 — Fundação                | 2026-12-10 | `8d0a609`            | Monorepo, ferramentas, CI, rota de saúde, página provisória          |
| 2 — Banco de dados          | 2026-12-10 | `80bebef`            | Prisma 7, schema completo do MVP, isolamento, testes com banco real  |
| 3 — Autenticação            | 2026-12-10 | _a registrar_        | Better Auth, cadastro, login, e-mail, senha, sessão, telas de acesso |

## Etapa 3 — Autenticação

### Realizado

- **Better Auth 1.7.30** (`apps/api/src/lib/auth.ts`) em `/api/auth/*`, com as regras da decisão **D-020**: cadastro com aceite dos termos validado no servidor, senha de 8 a 128 caracteres, sessão de 7 dias em cookie `httpOnly`, confirmação de e-mail (24 h), redefinição de senha (1 h, uso único, encerra outras sessões), limite de tentativas e verificação de origem.
- **Migration** `20261210223551_auth`: tabelas `Session`, `Account`, `Verification` e o campo `User.termsAcceptedAt`.
- Todo usuário novo recebe a assinatura **Gratuita**.
- **E-mails** em português (`src/lib/email/`): Resend em produção, console em desenvolvimento, memória nos testes.
- **Sessão no backend:** `requireAuth` (`src/middleware/session.ts`) responde 401 sem sessão e entrega o `userId` apenas a partir da sessão.
- **`GET /api/me`:** nome, e-mail, confirmação do e-mail e plano vigente (Pro vencido ou cancelado conta como Gratuito).
- **Variáveis novas:** `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`; em produção também `RESEND_API_KEY` e `EMAIL_FROM` (o servidor não inicia sem elas).
- **Frontend (mobile-first):** React Router; telas Entrar, Criar conta, Esqueci minha senha, Criar nova senha, E-mail confirmado; área logada provisória ("Olá, {nome}", plano, Sair, aviso de e-mail não confirmado com reenvio); páginas provisórias de Termos e Privacidade. Sem sessão, a área logada leva para Entrar; com sessão, as telas de entrada levam para a área logada. Mensagens de erro em português.
- A página provisória de status da Etapa 1 foi substituída pelas novas telas (`App.tsx` e `StatusBadge.tsx` removidos); a verificação de saúde continua em `/api/health`.
- Documentação: D-020, `README.md`, `CLAUDE.md`, `.env.example`.

### Testes realizados

| Verificação                                                                                                                     | Resultado                                          |
| ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `pnpm test` — 46 testes (shared 4, api 42)                                                                                      | ✅ passou                                          |
| Cadastro: plano Gratuito, aceite registrado, senha guardada com hash, cookie `httpOnly` + `SameSite=Lax`, e-mail de confirmação | ✅                                                 |
| Cadastro sem aceite dos termos → 400; senha curta e e-mail repetido recusados; cliente não consegue definir campos internos     | ✅                                                 |
| Login certo/errado, logout invalida a sessão, sessões independentes por usuário, rota protegida sem sessão → 401                | ✅                                                 |
| Confirmação de e-mail (link válido e inválido); redefinição de senha completa, link de uso único, sessões antigas encerradas    | ✅                                                 |
| "Esqueci minha senha" responde igual para e-mail cadastrado ou não                                                              | ✅                                                 |
| Limite de tentativas: 6ª tentativa → 429, outro IP continua liberado; login vindo de outra origem → 403                         | ✅                                                 |
| Plano vigente: Pro ativo, sem data de fim, vencido, cancelado, sem assinatura                                                   | ✅                                                 |
| **Teste do teste:** sem `requireAuth` e sem a checagem dos termos, 7 testes falharam; código restaurado                         | ✅                                                 |
| Fluxo completo no navegador (Playwright, iPhone 13): 15 verificações, do cadastro à redefinição de senha e novo login           | ✅                                                 |
| Nada salvo em `localStorage`/`sessionStorage`; cookie de sessão `httpOnly`                                                      | ✅                                                 |
| Erros no console do navegador                                                                                                   | ✅ só os 401 esperados de `/api/me` para visitante |
| Servidor de produção: rotas do app entregam a página, `/api/me` sem sessão → 401, login de outra origem → 403                   | ✅ verificado com curl                             |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                | ✅                                                 |
| Envio real pelo Resend                                                                                                          | ⏳ requer chave (homologação)                      |
| CI desta etapa                                                                                                                  | ⏳ executa após o push                             |

### Problemas pendentes

1. `docs/product-requirements.md` ainda não está no repositório.
2. Itens **[A DEFINIR]** em `business-rules.md` (limites numéricos, prazo de reverificação de taxas, ciclo de contagem de limites, limite diário de segurança).
3. Modelos de IA por papel: definir após testes de custo (Etapa 8).
4. **Homologação:** confirmar o cabeçalho de IP real do cliente no Railway e configurar o Better Auth (D-020); sem isso, o limite de tentativas fica compartilhado entre todos os usuários.
5. Resend: domínio de envio e chave, configurados direto no Railway (homologação).
6. Textos definitivos de Termos e Privacidade (Etapa 11, revisão do responsável).
7. Testes de componentes do frontend: avaliar na Etapa 4.
8. Neon ainda não configurado (homologação, Etapa 12).

## Próxima tarefa recomendada

**Etapa 4 — Estrutura do app e diagnóstico:** layout mobile-first e navegação, diagnóstico inicial, criação de perfil, negócio e jornadas por marketplace (`docs/roadmap.md`). O plano será apresentado para aprovação antes de começar.

## Etapa 2 — Banco de dados

### Realizado

- Prisma **7.10.1** e driver `@prisma/adapter-pg` 7.10.1 (versões fixadas — D-019).
- **Schema completo do MVP** (`apps/api/prisma/schema.prisma`): 15 tabelas e 16 enums, conforme `architecture.md`; `userId` indexado em todas as tabelas do usuário; exclusão em cascata a partir de `User`; restrições únicas (um negócio por usuário, uma jornada por marketplace); dinheiro em centavos e percentuais em pontos-base.
- **Migration inicial** `20261210214028_init`, aplicada no banco local de desenvolvimento.
- **Conexão** (`src/lib/prisma.ts`) e `DATABASE_URL` validada na inicialização — o servidor não sobe sem ela.
- **Isolamento** (`src/lib/user-scope.ts`): tipo `UserId`, filtro `ownedBy`, `requireFound`/`requireAffected` com 404.
- **`/api/health`** informa o estado do banco (`200 ok` ou `503 degraded`), sem detalhes internos; a página provisória mostra "Indisponível" quando o banco falha.
- **Testes com banco real** em banco exclusivo de testes, protegido contra uso de outro banco (o nome deve conter "test" e ser diferente do da aplicação).
- **CI:** PostgreSQL temporário para os testes.
- `docker-compose.yml` opcional para PostgreSQL local; `.env.example` atualizado; comandos `db:migrate`, `db:deploy`, `db:studio`.
- Documentação: D-019, `architecture.md` (ambientes e ajustes do modelo), `roadmap.md`, `CLAUDE.md`, `README.md`.

### Testes realizados

| Verificação                                                                                                               | Resultado                                                             |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `pnpm test` — 27 testes (shared 4, api 23)                                                                                | ✅ passou                                                             |
| Migrations criam exatamente as 15 tabelas previstas                                                                       | ✅                                                                    |
| Restrições: 1 negócio por usuário, 1 jornada por marketplace                                                              | ✅                                                                    |
| Exclusão do usuário remove todos os seus dados e preserva os de outro usuário                                             | ✅                                                                    |
| Exclusão de fornecedor mantém o produto sem vínculo                                                                       | ✅                                                                    |
| **Acesso cruzado:** B não lê, não altera e não exclui dados de A (404); A acessa os próprios                              | ✅                                                                    |
| **Teste do teste:** com o filtro de dono removido de propósito, os 3 testes de acesso cruzado falharam; código restaurado | ✅                                                                    |
| Proteção do banco de testes (ausente, igual ao da aplicação, nome sem "test")                                             | ✅                                                                    |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                          | ✅                                                                    |
| Servidor de produção: banco ligado → 200; banco desligado → 503 sem detalhes; religado → 200                              | ✅ verificado com curl                                                |
| Servidor sem `DATABASE_URL` recusa iniciar (mensagem só com o nome da variável)                                           | ✅                                                                    |
| Instalação do zero gera o cliente Prisma automaticamente                                                                  | ✅                                                                    |
| `docker-compose.yml`                                                                                                      | ⚠️ sintaxe validada; não executado (Docker indisponível nesta sessão) |
| CI da Etapa 1 (commit `8d0a609`): lint, tipos, testes, build e gitleaks                                                   | ✅ passou                                                             |
| CI desta etapa (commit `80bebef`)                                                                                         | ✅ passou                                                             |
