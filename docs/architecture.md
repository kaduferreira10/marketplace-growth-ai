# Arquitetura técnica

Versão: 1.0 (Etapa 0) · Status: **aprovado em 2026-12-10**

## 1. Visão geral

```
[Navegador / Smartphone]
   │  HTTPS · cookie de sessão httpOnly · mesmo domínio (sem CORS)
   ▼
[Serviço único Node.js — Hono]
   ├─ /api/auth/*      → Better Auth
   ├─ /api/*           → módulos de negócio
   ├─ /*               → build estático do React (SPA)
   ├─ middleware: headers de segurança → sessão → rate limit → validação Zod → erros
   ├─ ai/              → camada de IA independente de fornecedor
   └─ Prisma ──────────→ [PostgreSQL — Neon]
          ai/ ─────────→ [Claude API] (chave apenas no servidor)
          email ───────→ [Resend]
```

Princípios: um único serviço implantável, um único banco, nenhuma fila ou cache externo no MVP. Separar frontend em CDN, adicionar filas ou réplicas só quando houver necessidade medida.

## 2. Frontend (`apps/web`)

- **SPA** React + Vite + TypeScript + Tailwind CSS.
- **Organização por funcionalidade:** `features/<nome>/` contém páginas, componentes, hooks e chamadas de API daquela funcionalidade.
- **Dados do servidor:** TanStack Query (cache, carregamento, erro, revalidação). Sem biblioteca de estado global; estado local com React.
- **Cliente de API tipado:** cliente RPC do Hono (`hono/client`), com tipos inferidos das rotas do backend — sem geração de código.
- **Validação de formulários:** os mesmos schemas Zod de `packages/shared`.
- **Navegação (Documento Mestre, seção 5):** Início · Estrategista · Minha jornada · Ferramentas · Meu negócio · Configurações.
  - Smartphone: barra inferior com os 5 primeiros itens; Configurações no cabeçalho/menu do perfil.
  - Desktop: barra lateral.
- **Segurança:** nenhum segredo, nenhum token acessível por JavaScript. Respostas da IA renderizadas como Markdown **sem HTML bruto**.
- **Design system mínimo:** tokens de cor, tipografia e espaçamento no Tailwind; componentes base reutilizáveis (botão, campo, cartão, modal, barra de progresso, estados vazio/erro/carregamento).

## 3. Backend (`apps/api`)

- **Hono em Node.js** (não em edge), para usar Prisma e conexões ao Postgres sem adaptações de ambiente serverless.
- **Módulos por domínio** em `src/modules/<domínio>/`:
  - `routes.ts` — HTTP, validação Zod, obtém `userId` da sessão.
  - `service.ts` — regras de negócio.
  - `repository.ts` — acesso a dados via Prisma, sempre filtrado por `userId`.
  - `*.test.ts` — testes, incluindo acesso cruzado.
- **Domínios:** `auth`, `profile` (diagnóstico), `business`, `journey`, `tasks`, `planner`, `products`, `suppliers`, `fees`, `pricing`, `listings`, `strategist` (conversas), `activity`, `plans` (planos e limites), `account` (LGPD).
- **Configuração:** variáveis de ambiente validadas com Zod na inicialização; o servidor não sobe com configuração inválida.
- **Erros:** handler central; resposta padronizada `{ error: { code, message } }`; detalhes apenas nos logs do servidor, sem dados pessoais nem conteúdo de prompts.

## 4. Comunicação entre camadas

- REST/JSON sob `/api`, tipado de ponta a ponta pelo cliente RPC do Hono.
- Respostas do estrategista via **streaming (SSE)**.
- Mesmo domínio para frontend e API → cookie `SameSite=Lax`, sem CORS.
- Mutação protegida por verificação de origem (CSRF).

## 5. Banco de dados

PostgreSQL no Neon, acessado por Prisma.

- **Versão do Prisma:** fixar **Prisma 7**. A documentação do adaptador Prisma do Better Auth informa que o Prisma 8 ainda não é suportado. Revalidar na Etapa 2.
- **Conexão:** URL com pooling do Neon para a aplicação; URL direta para migrations.
- **Ambientes (D-019):** PostgreSQL local para desenvolvimento e testes automáticos (banco de testes separado, com proteção pelo nome); PostgreSQL temporário no CI; Neon apenas em homologação e produção.
- **IDs:** `cuid` (não sequenciais).
- **Dinheiro:** inteiros em centavos. **Percentuais:** inteiros em pontos-base (1% = 100).
- **Exclusão de conta:** `onDelete: Cascade` a partir de `User` em todas as tabelas do usuário.

### 5.1 Entidades

Todas as tabelas de dados do usuário têm `userId` (indexado), mesmo quando derivável pela relação, para tornar o filtro obrigatório simples e auditável. Todas têm `createdAt` e `updatedAt`.

| Entidade                | Campos principais                                                                                                                                                                                                                                    | Relações e restrições                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **User**                | id, email, name, emailVerified                                                                                                                                                                                                                       | Tabelas `Session`, `Account`, `Verification` gerenciadas pelo Better Auth |
| **EntrepreneurProfile** | salesExperience (enum), marketplaces (enum[]), capitalAvailableCents, hoursPerWeek, revenueGoalCents, nichesOfInterest (texto[]), hasProducts, hasSuppliers, mainDifficulties (texto[]), completedAt — respostas opcionais enquanto rascunho (D-021) | 1:1 User                                                                  |
| **Business**            | name, description, niche, memory (JSON validado por Zod), memoryUpdatedAt                                                                                                                                                                            | 1:1 User no MVP (`userId` único)                                          |
| **Journey**             | marketplace (enum `SHOPEE`/`MERCADO_LIVRE`), templateKey, templateVersion, currentPhase (enum de 6 fases), startedAt, completedAt                                                                                                                    | N:1 Business · único (`businessId`, `marketplace`)                        |
| **Task**                | journeyId?, phase?, templateTaskKey?, title, description, required, status (`TODO`/`DOING`/`DONE`/`SKIPPED`), source (`TEMPLATE`/`AI`/`USER`), order, dueDate?, completedAt                                                                          | N:1 Journey (opcional — sem jornada = tarefa avulsa do planejador)        |
| **PlanItem**            | kind (`GOAL`/`INVESTMENT`/`DECISION`), title, description, amountCents?, targetDate?, status, marketplace?                                                                                                                                           | N:1 Business — metas, planejamento de investimento e registro de decisões |
| **Product**             | name, description, status, supplierId?, costCents, pricing (JSON: último cálculo e taxas usadas)                                                                                                                                                     | N:1 Business · N:1 Supplier opcional                                      |
| **Supplier**            | name, contact, channel, notes                                                                                                                                                                                                                        | N:1 Business                                                              |
| **FeeProfile**          | marketplace, name, percentFeeBps, fixedFeeCents, sourceDescription, sourceUrl?, verifiedAt, notes                                                                                                                                                    | N:1 User — taxas cadastradas pelo usuário                                 |
| **Listing**             | productId?, marketplace, title, titleOptions (texto[]), description, features (texto[]), benefits (texto[]), sellingPoints (texto[]), keywords (texto[]), differentiation, version                                                                   | N:1 Product opcional                                                      |
| **Conversation**        | title, kind (`STRATEGIST`/`ONBOARDING`), summary, summaryUpToMessageId?                                                                                                                                                                              | N:1 Business                                                              |
| **Message**             | conversationId, role (`USER`/`ASSISTANT`), content, metadata (JSON: chamadas de ferramenta e propostas com status `PENDING`/`ACCEPTED`/`REJECTED`)                                                                                                   | N:1 Conversation                                                          |
| **ActivityLog**         | type, entityType?, entityId?, summary                                                                                                                                                                                                                | N:1 User — "Últimas atividades", histórico do negócio e indicadores       |
| **AiUsage**             | feature (`STRATEGIST`/`LISTING`/`ONBOARDING`/`SUMMARY`), provider, model, inputTokens, outputTokens, cachedInputTokens, estimatedCostMicros, success                                                                                                 | N:1 User — base dos limites e do custo médio por usuário                  |
| **Subscription**        | plan (`FREE`/`PRO`), status (`ACTIVE`/`EXPIRED`/`CANCELED`), billingPeriod (`MONTHLY`/`ANNUAL`)?, source (`MANUAL`), startsAt, endsAt?, notes                                                                                                        | 1:1 User                                                                  |

### 5.2 O que deliberadamente não é tabela

| Item                                         | Onde fica                                                       | Motivo                                                         |
| -------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------- |
| Marketplaces                                 | enum                                                            | Apenas dois, sem atributos próprios no MVP                     |
| Fases, tarefas-modelo e critérios da jornada | código versionado (`apps/api/src/journeys/`)                    | Conteúdo revisado em PR, versionado, sem editor administrativo |
| Planos e limites                             | configuração em código (`plans.ts`)                             | Poucos planos; números definidos após testes de custo          |
| Progresso da jornada                         | calculado a partir das tarefas                                  | Evita dado duplicado e inconsistente                           |
| Memória contextual                           | `Business.memory` + `Conversation.summary` + dados estruturados | Sem banco vetorial, conforme decisão                           |

## 6. Autenticação

- **Better Auth**, montado em `/api/auth/*` no Hono. Compatibilidade: Hono e Better Auth usam objetos Request/Response padrão da Web; há guia oficial de integração com Hono e adaptador oficial para Prisma (`@better-auth/prisma-adapter`, provider `postgresql`).
- **Método:** e-mail e senha, verificação de e-mail e recuperação de senha via Resend.
- **Sessão:** armazenada no nosso banco; cookie `httpOnly`, `Secure`, `SameSite=Lax`.
- **Proteção:** rate limit embutido do Better Auth nas rotas de autenticação; middleware no Hono injeta `user` e `session` no contexto e bloqueia rotas privadas.
- **Autorização:** por plano (Gratuito/Pro) via serviço `plans`, nunca pelo frontend.

## 7. Camada de IA independente de fornecedor

```
apps/api/src/ai/
├─ provider.ts          # interface LlmProvider (contrato neutro)
├─ providers/simulated.ts  # fornecedor simulado, sem custo (D-025)
├─ providers/anthropic.ts  # adaptador real, quando o uso pago for aprovado
├─ models.ts            # papéis → modelos (lidos do ambiente)
├─ prompts/             # prompts versionados (texto)
├─ tools/               # ferramentas do estrategista (schemas Zod)
├─ context-builder.ts   # monta o contexto do usuário com orçamento de tokens
├─ memory.ts            # resumos de conversa e propostas de memória
└─ usage.ts             # verificação de limite + registro de uso
```

- **Contrato neutro (`LlmProvider`):** `generate()` e `stream()` recebem mensagens, instruções de sistema, ferramentas (definidas com Zod e convertidas para JSON Schema) e, quando necessário, um schema de saída estruturada. Retornam texto, chamadas de ferramenta e uso normalizado (`inputTokens`, `outputTokens`, `cachedInputTokens`).
- **Nenhum tipo do SDK do fornecedor vaza** para fora de `providers/`. Trocar de fornecedor = escrever outro adaptador e mudar variáveis de ambiente.
- **Papéis de modelo:** `AI_MODEL_STRATEGIST` (estrategista, anúncios, análise inicial) e `AI_MODEL_FAST` (resumos e consolidação de memória). Modelos concretos definidos após testes de custo (ver `decisions.md`).
- **Estrategista único com laço de ferramentas no nosso servidor** (não usamos agentes hospedados), porque o Documento Mestre exige confirmação humana antes de alterar dados. Limite de iterações de ferramenta por mensagem.
- **Ferramentas do MVP:**
  - `calculate_pricing` — usa o mesmo cálculo determinístico da calculadora; nunca inventa taxas (usa as cadastradas ou pede ao usuário).
  - `propose_business_update` — propõe alteração em perfil, negócio, produto, fornecedor, meta ou decisão. Gera proposta `PENDING`; só é aplicada quando o usuário confirma na interface.
  - `propose_task` — propõe tarefa extra na jornada ou no planejador (também com confirmação).
- **Saída estruturada** (validada por Zod) no gerador de anúncios e na análise inicial.
- **Cache de prompt** para instruções fixas e contexto estável, reduzindo custo.

## 8. Memória contextual

Três camadas, sem banco vetorial:

1. **Dados estruturados:** perfil empreendedor, negócio, jornadas e fase atual, tarefas pendentes, produtos, custos, fornecedores, metas, decisões, taxas cadastradas.
2. **Fatos consolidados (`Business.memory`):** estratégias, preferências e conclusões relevantes, em JSON com schema Zod. Atualizados somente por propostas confirmadas pelo usuário ou por edição direta.
3. **Conversa:** resumo contínuo (`Conversation.summary`, gerado pelo modelo `FAST`) + últimas N mensagens.

O `context-builder` monta, a cada chamada, um bloco de contexto com orçamento máximo de tokens, priorizando: perfil → fase e próxima tarefa → fatos → dados relevantes à pergunta → resumo → mensagens recentes. Nunca inclui dados de outro usuário.

## 9. Segurança

| Risco                                  | Medida                                                                                                                                                                                       |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Acesso a dados de outro usuário (IDOR) | `userId` só da sessão; filtro obrigatório nos repositories; 404 para recursos alheios; IDs não sequenciais; testes de acesso cruzado por módulo                                              |
| Vazamento da chave de IA               | Somente em variável de ambiente do servidor; validada na inicialização; nunca registrada em log; `.env` no `.gitignore`; verificação de segredos no CI                                       |
| Abuso de custo de IA                   | Limite do plano verificado antes da chamada; limite de tamanho de mensagem e de contexto; rate limit por usuário; limite de iterações de ferramenta; alerta de gasto no painel do fornecedor |
| Prompt injection                       | A IA não executa ações com efeito colateral sem confirmação; contexto apenas do próprio usuário; saídas validadas por Zod                                                                    |
| Sessão / CSRF                          | Cookie `httpOnly`/`Secure`/`SameSite=Lax`; verificação de origem em mutações                                                                                                                 |
| XSS                                    | React escapa por padrão; Markdown sem HTML bruto; headers de segurança (CSP, `X-Content-Type-Options`, etc.)                                                                                 |
| Força bruta                            | Rate limit nas rotas de autenticação                                                                                                                                                         |
| Exposição em erros/logs                | Mensagens genéricas ao cliente; logs sem senhas, tokens, chaves ou conteúdo de conversas                                                                                                     |
| LGPD                                   | Política de privacidade e termos; consentimento no cadastro; exportação e exclusão de dados; informar o envio de dados ao fornecedor de IA conforme os termos vigentes desse fornecedor      |

## 10. Hospedagem

Serviço único Node.js (API + frontend estático) + Neon. Comparação Railway × Render e recomendação em `decisions.md` (D-008). **Nenhum deploy será feito sem autorização.**

Recomendações independentes do provedor:

- Hospedar o serviço e o banco Neon **na mesma região** para reduzir latência entre aplicação e banco.
- Variáveis de ambiente configuradas no painel do provedor, nunca no repositório.
- Ambiente de homologação separado antes do lançamento.

## 11. Estrutura do repositório

```
marketplace-growth-ai/
├─ CLAUDE.md
├─ README.md
├─ package.json
├─ pnpm-workspace.yaml
├─ tsconfig.base.json
├─ .env.example                    # somente nomes de variáveis
├─ .gitignore
├─ .github/workflows/ci.yml        # lint, typecheck, testes, verificação de segredos
├─ docs/
│  ├─ product-requirements.md      # Documento Mestre
│  ├─ MVP-SCOPE.md
│  ├─ architecture.md
│  ├─ business-rules.md
│  ├─ decisions.md
│  ├─ roadmap.md
│  └─ PROGRESS.md
├─ apps/
│  ├─ web/
│  │  ├─ index.html
│  │  └─ src/
│  │     ├─ main.tsx
│  │     ├─ app/                   # rotas, layout, providers
│  │     ├─ components/ui/         # componentes reutilizáveis
│  │     ├─ features/
│  │     │  ├─ auth/  onboarding/  dashboard/  journey/
│  │     │  ├─ strategist/  tools/ (listings, pricing)  planner/
│  │     │  ├─ business/  settings/
│  │     └─ lib/                   # cliente de API, utilitários
│  └─ api/
│     ├─ prisma/                   # schema.prisma, migrations (dados de demonstração: src/scripts/seed-demo.ts)
│     ├─ scripts/                  # scripts administrativos (ex.: ativar Pro manualmente)
│     └─ src/
│        ├─ index.ts               # inicialização do servidor
│        ├─ app.ts                 # composição do Hono
│        ├─ config/                # env (Zod), planos e limites
│        ├─ middleware/            # sessão, rate limit, erros, headers
│        ├─ lib/                   # prisma, auth, email
│        ├─ modules/<domínio>/     # routes, service, repository, testes
│        ├─ journeys/              # templates versionados (v1/shopee, v1/mercado-livre)
│        ├─ ai/                    # camada de IA (ver seção 7)
│        └─ test/                  # utilitários de teste (usuários A e B, banco de teste)
└─ packages/
   └─ shared/
      └─ src/                      # schemas Zod, tipos, enums, cálculo de precificação
```

O cálculo de precificação fica em `packages/shared` para ser usado pela calculadora no frontend (resposta imediata), pelo backend (validação e gravação) e pela ferramenta do estrategista — uma única implementação testada.
