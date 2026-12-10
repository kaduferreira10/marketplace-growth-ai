# Progresso do desenvolvimento

Última atualização: 2026-12-10

## Estado atual

**Etapa 1 — Fundação: concluída (aguardando revisão).** Próxima: Etapa 2 — Banco de dados.

## Etapas concluídas

| Etapa                       | Data       | Resumo                                                              |
| --------------------------- | ---------- | ------------------------------------------------------------------- |
| 0 — Documentação e decisões | 2026-12-10 | Documentos do projeto, decisões D-001 a D-016 aprovadas             |
| 1 — Fundação                | 2026-12-10 | Monorepo, ferramentas, CI, rota de saúde, página inicial provisória |

## Etapa 1 — Fundação

### Realizado

- Monorepo pnpm com `apps/api`, `apps/web` e `packages/shared`; TypeScript estrito (6.0 — ver D-018).
- **API (Hono em Node.js):** rota `GET /api/health`; cabeçalhos de segurança (CSP, HSTS, `X-Frame-Options`, `nosniff`); 404 em JSON para rotas de API inexistentes; tratamento central de erros com mensagem genérica; variáveis de ambiente validadas com Zod (o erro lista só os nomes, nunca os valores); entrega do build do frontend em produção com fallback da SPA.
- **Frontend (React + Vite + Tailwind + TanStack Query):** página provisória mobile-first que consulta a API pelo cliente tipado do Hono (`hono/client`); tokens de design (visual neutro, D-017); componentes base `Button`, `Card` e `StatusBadge`.
- **Compartilhado:** enum de marketplaces e schema da resposta de saúde.
- **Qualidade:** ESLint, Prettier, Vitest; CI no GitHub Actions (formatação, lint, tipos, testes, build) e verificação de segredos com gitleaks.
- `.gitignore` (bloqueia `.env`), `.env.example` (sem valores sensíveis).
- Documentação: decisões D-017 e D-018, plano de uso do Railway em D-008, comandos no `CLAUDE.md`, instruções no `README.md`.

### Testes realizados

| Verificação                                                                                                                   | Resultado                 |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `pnpm test` — 12 testes (shared 4, api 8)                                                                                     | ✅ passou                 |
| `pnpm typecheck` (3 pacotes)                                                                                                  | ✅ passou                 |
| `pnpm lint`                                                                                                                   | ✅ sem problemas          |
| `pnpm format:check`                                                                                                           | ✅ passou                 |
| `pnpm build` (web + api)                                                                                                      | ✅ passou                 |
| Servidor de produção: `/api/health` 200; `/minha-jornada` entrega a SPA; `/api/x` 404 JSON; cabeçalhos de segurança presentes | ✅ verificado com curl    |
| `pnpm start` executado a partir da raiz                                                                                       | ✅ entrega frontend e API |
| `pnpm dev`: proxy do Vite para a API                                                                                          | ✅ verificado             |
| Navegador (Chromium) em iPhone 13 e desktop: página carrega, status "Conectado", nenhum erro no console (CSP compatível)      | ✅ verificado             |
| CI no GitHub Actions e gitleaks                                                                                               | ⏳ executa após o push    |

### Problemas pendentes

1. `docs/product-requirements.md` ainda não está no repositório; adicionar e conferir se o conteúdo é idêntico ao texto analisado.
2. Itens **[A DEFINIR]** em `business-rules.md` (limites numéricos, prazo de reverificação de taxas, ciclo de contagem de limites, limite diário de segurança).
3. Modelos de IA por papel: definir após testes de custo (Etapa 8).
4. Rate limit ainda não implementado (previsto para as Etapas 3 e 11).
5. Testes de componentes do frontend ainda não configurados; avaliar na Etapa 4, quando houver telas com lógica.

## Próxima tarefa recomendada

**Etapa 2 — Banco de dados:** Prisma 7, conexão com o Neon (branches de desenvolvimento e teste), schema inicial e migrations.

**Necessário do responsável antes da Etapa 2:** criar um projeto no Neon e fornecer as connection strings (com pooling e direta) **por um canal seguro** — nunca no chat nem no repositório. Será explicado como fazer no início da etapa.
