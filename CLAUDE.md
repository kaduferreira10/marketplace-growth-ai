# CLAUDE.md — Instruções permanentes de desenvolvimento

Este arquivo orienta qualquer sessão de desenvolvimento (humana ou assistida por IA) no Marketplace Growth AI. Leia-o por inteiro antes de qualquer alteração.

## 1. Fontes de verdade (nesta ordem)

1. `docs/product-requirements.md` — Documento Mestre do Produto (referência funcional principal).
2. `docs/MVP-SCOPE.md` — o que está dentro e fora do MVP. É um contrato.
3. `docs/decisions.md` — decisões arquiteturais e comerciais aprovadas.
4. `docs/business-rules.md` — regras de negócio (cálculos, limites, jornada, IA).
5. `docs/architecture.md` — arquitetura, modelo de dados e estrutura do repositório.
6. `docs/PROGRESS.md` — estado atual e próxima tarefa.

Se houver conflito entre documentos, **pare e pergunte**. Não resolva por conta própria.

## 2. Regras obrigatórias

1. Não implementar funcionalidades fora do escopo aprovado (`docs/MVP-SCOPE.md`).
2. Não criar complexidade desnecessária. Entre duas soluções, preferir a mais simples que atenda aos requisitos.
3. Não duplicar código quando houver possibilidade de reutilização (`packages/shared`, componentes de UI, services).
4. Nunca expor credenciais ou chaves de API. Segredos existem apenas em variáveis de ambiente do servidor.
5. Não armazenar dados sensíveis no frontend (nada de tokens em `localStorage`; sessão só em cookie `httpOnly`).
6. Não presumir que algo funciona sem testar.
7. Não substituir tecnologias nem adicionar dependências sem autorização registrada em `docs/decisions.md`.
8. Não apagar ou sobrescrever arquivos importantes sem explicar o impacto.
9. Não inventar taxas, regras, tendências, dados de demanda, vendas, concorrência ou integrações dos marketplaces — nem no código, nem em textos, nem em prompts, nem em dados de seed.
10. Não implementar integrações externas sem autorização.
11. Mobile-first: toda tela deve ser projetada primeiro para smartphone.
12. Isolamento de dados por usuário é inegociável (ver seção 5).
13. Registrar decisões relevantes em `docs/decisions.md`.
14. Manter o projeto executável a cada etapa.
15. Não iniciar uma etapa sem plano aprovado quando houver mudança de escopo ou arquitetura.
16. Não fazer deploy, commit ou push sem autorização explícita do responsável.
17. Dados de demonstração devem ser claramente identificados como tal e nunca apresentados como reais.

## 3. Stack aprovada

| Camada       | Tecnologia                                                                  |
| ------------ | --------------------------------------------------------------------------- |
| Monorepo     | pnpm workspaces                                                             |
| Frontend     | React + Vite + TypeScript + Tailwind CSS + TanStack Query                   |
| Backend      | Hono (Node.js) + TypeScript                                                 |
| Validação    | Zod (compartilhado entre frontend e backend)                                |
| Banco        | PostgreSQL (Neon) + Prisma                                                  |
| Autenticação | Better Auth (adaptador Prisma)                                              |
| E-mail       | Resend                                                                      |
| IA           | Anthropic (Claude API) por trás de uma interface independente de fornecedor |
| Testes       | Vitest                                                                      |

Dependências aprovadas além desta tabela estão em `docs/decisions.md` (D-017 e D-018); itens ainda pendentes ficam na seção "Pendentes de aprovação".

## 4. Convenções

- **Idioma:** interface, documentação e mensagens ao usuário em **português do Brasil**. Identificadores de código (variáveis, funções, tabelas) em **inglês**.
- **TypeScript estrito** (`strict: true`). Proibido `any` sem justificativa em comentário.
- **Backend em camadas:** `routes` (HTTP + validação) → `service` (regra de negócio) → `repository` (acesso a dados). Rotas não acessam o Prisma diretamente.
- **Validação:** toda entrada externa (body, query, params, respostas da IA) é validada com Zod.
- **Valores monetários:** armazenados e calculados em **centavos (inteiros)**. Percentuais em pontos-base ou decimal com precisão definida em `docs/business-rules.md`.
- **Erros:** respostas de erro padronizadas, sem stack trace nem detalhes internos para o cliente.
- **Componentes:** reutilizáveis, com estados de carregamento, vazio e erro.
- **Commits:** pequenos e descritivos, em português, no branch de desenvolvimento designado.

## 5. Isolamento de dados (regra crítica)

- O `userId` vem **exclusivamente** da sessão autenticada (`requireAuth` em `apps/api/src/middleware/session.ts` → `c.get('user').id`). Nunca do body, query ou params.
- Todo repository de dados do usuário recebe `userId` como parâmetro obrigatório e filtra por ele em **toda** consulta, inclusive em `update` e `delete` (`where: { id, userId }`).
- Recurso de outro usuário responde **404** (não 403), para não revelar existência.
- Todo módulo novo precisa de **teste de acesso cruzado**: usuário B não consegue ler, alterar ou excluir dados do usuário A.
- O contexto enviado à IA é montado apenas com dados do usuário autenticado.

## 6. Regras para a IA do produto

- Código de IA fica somente em `apps/api/src/ai/`. Nenhum módulo chama o SDK do fornecedor diretamente — sempre pela interface `LlmProvider`.
- Modelos são configurados por variável de ambiente, por "papel" (ex.: `AI_MODEL_STRATEGIST`, `AI_MODEL_FAST`), nunca fixos no código de negócio.
- Prompts versionados em arquivos, sem dados do usuário embutidos no texto fixo.
- Toda chamada registra uso (`AiUsage`) e passa pela verificação de limite do plano **antes** de ser feita.
- A IA nunca afirma taxas, dados de demanda, vendas ou concorrência. Números de taxa vêm apenas do cadastro do usuário.
- Alterações em dados do negócio sugeridas pela IA viram **propostas** que o usuário confirma; nada é gravado sem confirmação.
- Um único estrategista (sem múltiplos agentes autônomos). Sem banco vetorial no MVP.

## 7. Método de trabalho por etapa

Antes: analisar objetivo, dependências, arquivos afetados e apresentar plano.
Durante: alterações pequenas, testes, correção de erros, verificação de regressões.
Ao final, apresentar: o que foi feito, arquivos criados/alterados, testes executados, resultados, pendências e próxima etapa — e atualizar `docs/PROGRESS.md`.

## 8. Comandos

| Comando                             | O que faz                                                                              |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm install`                      | Instala as dependências (Node.js 22+ e pnpm 10)                                        |
| `pnpm dev`                          | API (porta 3000, recarga automática) + frontend Vite (porta 5173, com proxy de `/api`) |
| `pnpm test`                         | Testes (Vitest) de todos os pacotes                                                    |
| `pnpm typecheck`                    | Verificação de tipos (TypeScript)                                                      |
| `pnpm lint`                         | ESLint                                                                                 |
| `pnpm format` / `pnpm format:check` | Prettier (formatar / verificar)                                                        |
| `pnpm build`                        | Build do frontend (`apps/web/dist`) e da API (`apps/api/dist`)                         |
| `pnpm start`                        | Executa o build da API; com `NODE_ENV=production`, também entrega o frontend           |

Antes de concluir qualquer etapa: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

### Banco de dados

| Comando           | O que faz                                                                   |
| ----------------- | --------------------------------------------------------------------------- |
| `pnpm db:migrate` | Cria/aplica migrations no banco de desenvolvimento (`prisma migrate dev`)   |
| `pnpm db:deploy`  | Aplica migrations pendentes sem criar novas (homologação/produção)          |
| `pnpm db:studio`  | Abre o Prisma Studio                                                        |
| `pnpm db:seed`    | Cria a conta de demonstração (dados fictícios), só em desenvolvimento local |

- O cliente Prisma é gerado automaticamente no `pnpm install` (`apps/api/src/generated`, não versionado).
- Os testes exigem `TEST_DATABASE_URL` (banco exclusivo, nome com "test"); os dados desse banco são apagados a cada teste.
- Nunca usar `prisma migrate reset` nem comandos destrutivos em bancos que não sejam de teste sem autorização explícita.
- Acesso a dados do usuário: sempre `ownedBy(userId, id)` + `requireFound`/`requireAffected` (`apps/api/src/lib/user-scope.ts`).

### Scripts administrativos

| Comando                                                                                         | O que faz                       |
| ----------------------------------------------------------------------------------------------- | ------------------------------- |
| `pnpm admin:plan --email X`                                                                     | Mostra o plano vigente da conta |
| `pnpm admin:plan --email X --pro --period MONTHLY\|ANNUAL [--start AAAA-MM-DD] [--notes "..."]` | Ativa o Pro manualmente (D-006) |
| `pnpm admin:plan --email X --free [--notes "..."]`                                              | Volta a conta ao Gratuito       |

Em produção, depois do build: `pnpm --filter @mgai/api admin:plan:prod --email X ...`. Só com autorização do responsável.
