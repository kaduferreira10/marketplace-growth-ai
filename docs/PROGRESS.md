# Progresso do desenvolvimento

Última atualização: 2026-12-10

## Estado atual

**Etapa 2 — Banco de dados: concluída (aguardando revisão).** Próxima: Etapa 3 — Autenticação.

## Etapas concluídas

| Etapa                       | Data       | Commit               | Resumo                                                              |
| --------------------------- | ---------- | -------------------- | ------------------------------------------------------------------- |
| 0 — Documentação e decisões | 2026-12-10 | `f651522`, `1a45ae3` | Documentos do projeto, decisões D-001 a D-016                       |
| 1 — Fundação                | 2026-12-10 | `8d0a609`            | Monorepo, ferramentas, CI, rota de saúde, página provisória         |
| 2 — Banco de dados          | 2026-12-10 | _a registrar_        | Prisma 7, schema completo do MVP, isolamento, testes com banco real |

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
| CI desta etapa                                                                                                            | ⏳ executa após o push                                                |

### Problemas pendentes

1. `docs/product-requirements.md` ainda não está no repositório.
2. Itens **[A DEFINIR]** em `business-rules.md` (limites numéricos, prazo de reverificação de taxas, ciclo de contagem de limites, limite diário de segurança).
3. Modelos de IA por papel: definir após testes de custo (Etapa 8).
4. Rate limit ainda não implementado (Etapas 3 e 11).
5. Testes de componentes do frontend: avaliar na Etapa 4.
6. Neon ainda não configurado (previsto para a homologação, Etapa 12).

## Próxima tarefa recomendada

**Etapa 3 — Autenticação:** Better Auth (tabelas de sessão/conta), cadastro, login, logout, verificação de e-mail e recuperação de senha com Resend, middleware de sessão, rotas protegidas e telas de autenticação.

**Necessário do responsável na Etapa 3:** conta no Resend. Para os testes, os e-mails serão simulados (nenhum envio real); a chave do Resend só será necessária para envio real, configurada fora do chat.
