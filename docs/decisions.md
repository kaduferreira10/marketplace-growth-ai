# Registro de decisões

Formato: cada decisão tem identificador, data, status (**Aprovada**, **Proposta** ou **Pendente**), contexto, decisão e consequências. Decisões aprovadas só mudam com nova decisão registrada.

---

## D-001 · Stack base

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** React + Vite + TypeScript + Tailwind CSS no frontend; Hono no backend; PostgreSQL no Neon com Prisma; GitHub para versionamento.
- **Consequências:** stack única em TypeScript, tipos compartilhados entre frontend e backend.

## D-002 · Monorepo com pnpm workspaces

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** um repositório com `apps/web`, `apps/api` e `packages/shared`. Sem Turborepo/Nx.
- **Consequências:** schemas Zod e cálculo de precificação compartilhados; ferramentas de orquestração de monorepo só se o tempo de build justificar.

## D-003 · Fornecedor de IA: Anthropic, com camada independente

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** começar com a Claude API (Anthropic), acessada exclusivamente pela interface `LlmProvider` em `apps/api/src/ai/`. Modelos configurados por papel via variáveis de ambiente.
- **Observação:** o Claude Code (ferramenta de desenvolvimento) e a Claude API (serviço usado pelo produto) são serviços distintos, com contas e cobrança próprias. A chave da API do produto é criada no Console da Anthropic e configurada apenas no servidor.
- **Consequências:** troca de fornecedor exige apenas novo adaptador e novas variáveis de ambiente.

## D-004 · Autenticação: Better Auth

- **Data:** 2026-12-10 · **Status:** Aprovada (com verificação de compatibilidade abaixo)
- **Verificação de compatibilidade** (documentação oficial do Better Auth e do Hono, consultada em 2026-12-10):
  - **Hono:** compatível. Ambos usam Request/Response padrão da Web; há guia oficial de integração com Hono no Better Auth e exemplo oficial na documentação do Hono.
  - **Prisma:** compatível via adaptador oficial `@better-auth/prisma-adapter` (`provider: "postgresql"`). **Restrição:** a documentação do adaptador informa que o **Prisma 8 ainda não é suportado**; recomenda instalar o **Prisma 7** explicitamente. O Prisma 7 usa _driver adapter_ para PostgreSQL.
  - **Ação:** fixar Prisma 7 na Etapa 2 e revalidar a compatibilidade com as versões então vigentes antes de instalar.
- **Fontes:** [Better Auth — Hono](https://better-auth.com/docs/integrations/hono), [Better Auth — Prisma adapter](https://better-auth.com/docs/adapters/prisma), [Hono — Better Auth](https://hono.dev/examples/better-auth).
- **Consequências:** sessões no nosso banco, cookie `httpOnly`, sem custo ou dependência de serviço externo de autenticação.

## D-005 · Bibliotecas de apoio

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** Zod (validação), TanStack Query (dados no frontend), Vitest (testes), pnpm workspaces.

## D-006 · Pagamentos adiados; Pro com ativação manual

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** sem gateway, checkout ou cobrança recorrente na primeira validação comercial. Implementar planos (Gratuito/Pro), permissões e limites, com ativação manual do Pro por script interno (`Subscription.source = MANUAL`).
- **Consequências:** o modelo `Subscription` já prevê campos para um provedor futuro sem exigir migração complexa.

## D-007 · E-mail transacional: Resend

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** Resend para verificação de e-mail e recuperação de senha.
- **Dependência:** domínio próprio verificado no Resend antes do lançamento.

## D-008 · Hospedagem: Railway

- **Data:** 2026-12-10 · **Status:** Aprovada — **Railway** (Free na homologação, Hobby antes dos clientes pagantes), com banco no Neon. Deploy somente na Etapa 12, com autorização.
- **Requisitos:** um serviço Node.js sempre ativo (API + frontend estático), conexão ao Neon por connection string, variáveis de ambiente seguras, HTTPS, domínio próprio, baixo custo.

| Critério              | Railway                                                                                                                                                                          | Render                                                                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Modelo de preço       | Plano Hobby: US$ 5/mês, que inclui US$ 5 de uso; uso acima disso é cobrado à parte (cobrança por consumo de CPU, memória e tráfego) — _documentação oficial_                     | Instância Starter: US$ 7/mês por serviço (0,5 vCPU, 512 MB), workspace Hobby sem custo — _fontes de terceiros, não verificado na página oficial_ |
| Plano gratuito        | Plano Free: US$ 0, US$ 5 de uso/mês, sem cartão; serviços hibernam quando ociosos e param quando o crédito acaba; contas novas têm 30 dias de avaliação — _documentação oficial_ | Serviço gratuito hiberna após ~15 min sem uso, com partida lenta — inadequado para produção — _fontes de terceiros_                              |
| Custo estimado no MVP | Próximo do mínimo de US$ 5/mês com baixo tráfego; varia com o uso (_estimativa_)                                                                                                 | Fixo em ~US$ 7/mês por serviço (_estimativa_)                                                                                                    |
| Previsibilidade       | Menor (por consumo)                                                                                                                                                              | Maior (preço fixo)                                                                                                                               |
| Integração com Neon   | Connection string externa — equivalente                                                                                                                                          | Connection string externa — equivalente                                                                                                          |
| Regiões               | Hobby: EUA, Europa e Sudeste Asiático; sem região no Brasil — _documentação oficial_                                                                                             | Sem região no Brasil (_a confirmar_)                                                                                                             |
| Conta                 | **Verificada:** existe conta Railway autenticada nesta sessão de desenvolvimento (via integração MCP). Nenhum projeto foi criado ou inspecionado.                                | Não verificável nesta sessão                                                                                                                     |

- **Decisão:** **Railway**, aprovada pelo responsável em 2026-12-10. Para um serviço com pouco tráfego, o custo tende a ficar no mínimo mensal, e a conta já existe. O Render é a alternativa se a previsibilidade de preço fixo for prioridade.
- **Plano de uso:** plano **Free** (US$ 0, US$ 5 de uso/mês, serviços hibernam quando ociosos e param quando o crédito acaba) para homologação e testes; migrar para o **Hobby** antes dos primeiros clientes pagantes. Durante o desenvolvimento, tudo roda localmente. Fonte: [Railway — Free Plan](https://docs.railway.com/pricing/free-plan).
- **Recomendações comuns:** serviço e banco Neon na mesma região (provavelmente costa leste dos EUA); configurar alertas de gasto; confirmar preços nas páginas oficiais antes de contratar.
- **Limitação desta análise:** as páginas oficiais de preço de Railway e Render não puderam ser acessadas desta sessão (restrição de rede). Os dados do Railway vêm da documentação oficial (docs.railway.com); os do Render, de fontes de terceiros. Confirmar o preço vigente do Railway antes de contratar.
- **Fontes:** [Railway — Pricing Plans](https://docs.railway.com/pricing/plans), [Railway — Railway Metal (regiões)](https://docs.railway.com/platform/railway-metal), [Render — comparativo Free × Starter](https://actualdatabase.com/render-free-vs-starter-pricing/), [Render — calculadora de custo](https://makerkit.dev/pricing-calculator/render).

## D-009 · Taxas dos marketplaces: cadastro manual pelo usuário

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** perfis de taxa com marketplace, valor percentual, valor fixo, fonte e data de verificação, editáveis pelo usuário. A plataforma não fornece valores predefinidos no MVP e nunca apresenta valores não verificados como oficiais.

## D-010 · Escopo do MVP

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** conforme `MVP-SCOPE.md`: um negócio por usuário; Shopee e Mercado Livre; jornada por templates versionados complementada pela IA; memória estruturada; sem integrações diretas; sem pesquisa automatizada com dados reais; sem automações complexas. O estrategista pode sugerir produtos e critérios de validação, sem inventar dados de demanda, vendas ou concorrência.

## D-011 · Planos Gratuito e Pro

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** Pro a R$ 29,90/mês e R$ 197,00/ano (experimentais). Limites numéricos de IA definidos após testes de custo.

## D-012 · Estrategista único e sem banco vetorial

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** um único estrategista com laço de ferramentas no nosso servidor; sem múltiplos agentes independentes; sem banco vetorial. Memória em três camadas (ver `architecture.md`, seção 8).

## D-013 · Serviço único em Node.js, mesmo domínio

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** Hono em Node.js servindo a API e o build estático do React no mesmo domínio.
- **Motivo:** evita CORS, simplifica cookies de sessão e reduz custo a um único serviço. Rodar em Node (e não em edge) evita adaptações do Prisma para ambientes serverless.

## D-014 · Jornada, próxima ação e análise inicial

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:**
  - templates de jornada em código versionado, com tarefas genéricas e verificáveis, revisadas pelo responsável do produto;
  - próxima melhor ação por regra determinística (primeira tarefa obrigatória pendente da fase atual);
  - análise inicial da IA gerada uma única vez ao concluir o diagnóstico.
- **Motivo:** previsibilidade, custo baixo e conteúdo sempre disponível, mesmo se a IA falhar.

## D-015 · Cálculos monetários e precificação compartilhada

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** valores em centavos inteiros e percentuais em pontos-base; cálculo de precificação em `packages/shared`, usado por frontend, backend e ferramenta da IA.

## D-016 · Ferramentas do estrategista com confirmação

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** ferramentas `calculate_pricing`, `propose_business_update` e `propose_task`. Qualquer alteração de dados vira proposta `PENDING`, aplicada só após confirmação do usuário.

---

## D-017 · Dependências de frontend e identidade visual

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Decisão:** React Router (navegação), react-markdown sem HTML bruto (respostas da IA) e lucide-react (ícones). Visual inicial neutro e profissional, com tokens no Tailwind, fácil de substituir quando houver identidade visual.
- **Instalação:** cada biblioteca é instalada na etapa em que passa a ser usada.

## D-018 · Versões e ferramentas da Fundação

- **Data:** 2026-12-10 · **Status:** Aprovada (parte do lint/format previsto na Etapa 1)
- **Decisão:**
  - **TypeScript 6.0** (não o 7): o `typescript-eslint` exige TypeScript < 6.1. Reavaliar quando houver suporte.
  - **ESLint + typescript-eslint** (lint) e **Prettier** (formatação).
  - **tsx** para executar a API em desenvolvimento e **tsup** para gerar o build da API (empacota `packages/shared`).
  - **@hono/node-server** para rodar o Hono em Node.js e servir o build do frontend.
  - **gitleaks** no CI para detectar segredos versionados por engano.
- **Consequências:** ferramentas padrão do ecossistema, sem dependências pesadas.

## D-019 · Banco de dados: ambientes, schema inicial e testes

- **Data:** 2026-12-10 · **Status:** Aprovada
- **Ambientes:** PostgreSQL **local** para desenvolvimento e testes automáticos; PostgreSQL **temporário** no CI (GitHub Actions); **Neon** somente em homologação e produção, com as connection strings configuradas direto no Railway. Motivo: nenhuma credencial real passa pela sessão de desenvolvimento nem pelo GitHub; testes rápidos, isolados e sem custo. O código usa o mesmo driver (`@prisma/adapter-pg`) em todos os ambientes.
- **Versões:** Prisma **7.10.1** e `@prisma/adapter-pg` 7.10.1, fixadas. O npm já publica o Prisma 8 (release candidate) como `latest`; o adaptador do Better Auth 1.7.30 aceita Prisma 5, 6 e 7.
- **Schema:** todas as tabelas do MVP criadas na migration inicial (15 tabelas). Tabelas de sessão/conta do Better Auth serão adicionadas na Etapa 3.
- **Ajustes ao modelo de `architecture.md`:** removido `Business.stage` (o estágio já é a fase de cada jornada — evita dado duplicado); adicionado `Listing.titleOptions` (RN-09 prevê opções de título).
- **Testes de banco:** `prisma migrate deploy` antes da suíte e limpeza dos dados entre testes pelo próprio código, apenas em banco cujo nome contém "test" e que seja diferente do banco da aplicação. O `prisma migrate reset` não é usado: o Prisma bloqueia esse comando quando executado por assistentes de IA, e a proteção é mantida.
- **Isolamento:** `src/lib/user-scope.ts` define o tipo `UserId` (só criado a partir da sessão), o filtro `ownedBy(userId, id)` e as verificações `requireFound`/`requireAffected`, que respondem 404. Alterações e exclusões usam `updateMany`/`deleteMany` com `ownedBy`.
- **Conveniência local:** `docker-compose.yml` opcional com PostgreSQL 16 (bancos `mgai_dev` e `mgai_test`).

## D-020 · Autenticação

- **Data:** 2026-12-10 · **Status:** Aprovada (plano da Etapa 3)
- **Biblioteca:** Better Auth **1.7.30** com o adaptador Prisma que já vem no pacote (`better-auth/adapters/prisma`); cliente React do mesmo pacote no frontend. Telemetria desligada.
- **Regras de acesso:**
  - Login permitido antes de confirmar o e-mail; os recursos de IA exigirão e-mail confirmado (RN-01.2, Etapa 8). Aviso na área logada com opção de reenviar o link.
  - Cadastro exige aceite dos termos de uso e da política de privacidade, validado **no servidor** (`TERMS_NOT_ACCEPTED`); a data do aceite fica em `User.termsAcceptedAt`. Textos provisórios em `/termos` e `/privacidade`; texto definitivo na Etapa 11, com revisão do responsável.
  - Senha de 8 a 128 caracteres, sem regras de composição.
  - Sessão de 7 dias, renovada a cada dia de uso, somente em cookie `httpOnly` (`SameSite=Lax`; `Secure` em HTTPS). Nada em `localStorage`.
  - Links: confirmação de e-mail vale 24 h; redefinição de senha vale 1 h, é de uso único e encerra as outras sessões.
  - "Esqueci minha senha" responde igual para e-mails cadastrados ou não.
  - Todo usuário novo recebe a assinatura `FREE` (RN-01.4).
- **Proteções:** verificação de origem sempre ativa (o Better Auth a desliga por padrão em `NODE_ENV=test`; foi forçada para que os testes cubram o comportamento real); `csrf` do Hono em `/api/*`; limite de tentativas em memória por IP: entrar e cadastrar 5/min, "esqueci minha senha" e reenvio de confirmação 3/min.
- **E-mail:** interface `EmailSender`. Produção usa Resend (`RESEND_API_KEY` e `EMAIL_FROM` obrigatórias, `BETTER_AUTH_URL` em HTTPS). Desenvolvimento mostra o e-mail no console (nenhum envio real); testes guardam em memória.
- **Frontend:** React Router 8.5.4 (aprovado em D-017). Dados da sessão vêm de `GET /api/me` (TanStack Query), fonte única para a interface.
- **Pendente para a homologação (Etapa 12):** confirmar qual cabeçalho o Railway usa para o IP real do cliente e configurar `advanced.ipAddress` do Better Auth. Sem um IP confiável, o limite de tentativas passa a ser compartilhado por todos os usuários (risco de bloqueio geral). O limite em memória vale para uma instância; com mais instâncias, mover para o banco.

## D-021 · Estrutura do app e diagnóstico inicial

- **Data:** 2026-12-11 · **Status:** Aprovada (Etapa 4 executada com autorização do responsável, sem plano prévio)
- **Navegação:** as seis seções do Documento Mestre. No celular, menu inferior com cinco (Início, Estrategista, Jornada, Ferramentas, Negócio) e Configurações no topo, porque seis itens não cabem com conforto numa barra inferior. Em telas maiores, menu lateral com as seis. Ícones: lucide-react 1.89.0 (D-017).
- **Diagnóstico:** somente as nove perguntas do Documento Mestre, em oito passos, salvos no servidor a cada passo para poder retomar (RN-02.1). Por isso as respostas de `EntrepreneurProfile` ficam opcionais enquanto é rascunho; `completedAt` marca a conclusão, quando todas são validadas. Novo campo `marketplaces`, para guardar a escolha antes de criar as jornadas.
- **Respostas:** valores em reais convertidos para centavos; objetivo de faturamento **por mês**; tempo em horas por semana (1 a 112); até 5 nichos e até 8 dificuldades, em texto. As dificuldades têm sugestões genéricas (escolher o que vender, fornecedores, preço, anúncios, primeiras vendas, tempo, custos e lucro) e aceitam texto próprio. Nichos não têm sugestões, para não insinuar tendências.
- **Conclusão (uma vez só, numa transação):** cria perfil, negócio, uma jornada por marketplace na fase Descoberta e o registro de atividade. Concluir de novo ou alterar o rascunho depois responde 409; a edição das respostas fica para "Meu negócio" (Etapa 6).
- **Negócio:** o diagnóstico não pergunta o nome ("não solicitar informações desnecessárias"); o negócio nasce como "Meu negócio" e poderá ser renomeado na Etapa 6.
- **Jornadas sem tarefas por enquanto:** a jornada registra o template vigente (versão 1), mas as tarefas chegam com o conteúdo dos templates na Etapa 5, após revisão do responsável (RN-03.8). Como ainda não há usuários reais, não é preciso migrar jornadas antigas.
- **Análise inicial da IA (RN-02.3):** fica para a Etapa 9, como previsto no roadmap. O diagnóstico já é válido sem ela (RN-02.4).
- **Seções futuras:** Estrategista e Ferramentas mostram apenas o que virá, sem simular funcionalidade.
- **Dados de demonstração:** `pnpm db:seed` cria uma única conta `demo@exemplo.test` ("Conta de demonstração", negócio "Loja de demonstração (dados fictícios)"), com senha aleatória exibida uma vez. Só roda com `NODE_ENV=development` e banco local. Não contém taxas, vendas, demanda nem dados de marketplace.
- **Validação e erros:** schemas do diagnóstico em `packages/shared` (frontend e API), com mensagens em português; corpo validado com o `validator` nativo do Hono (sem dependência nova); erros de regra de negócio com código estável (`AppError`).

## D-022 · Jornada: templates, tarefas, fases e próxima ação

- **Data:** 2026-12-11 · **Status:** Aprovada (Etapa 5 autorizada pelo responsável). **Conteúdo dos templates v1: rascunho, aguardando revisão (RN-03.8).**
- **Templates em código** (`apps/api/src/modules/journey/templates.ts`), validados com Zod nos testes: objetivo, explicação, tarefas, recomendações e critério de conclusão de cada fase. Mesmo texto para os dois marketplaces, com o nome e o artigo certos ("na Shopee", "no Mercado Livre"). Um teste impede números, percentuais e valores no conteúdo.
- **Tarefas copiadas para a jornada** quando ela é criada (na conclusão do diagnóstico), com a chave do template. Índice único (jornada + chave do template) impede duplicatas. Jornadas criadas na Etapa 4, só em bancos locais, ficaram sem tarefas: basta criar uma conta nova.
- **Status das tarefas pelo usuário:** pendente, feita ou pulada. Pular exige confirmação na interface. "Em andamento" (`DOING`) fica sem uso por enquanto.
- **Fases:** a conclusão é uma ação do usuário ("Concluir fase e avançar"), liberada quando todas as obrigatórias estão feitas ou puladas. Fases concluídas ficam travadas; fases futuras aceitam tarefas marcadas como já feitas (RN-03.6). Ao concluir a sexta fase, a jornada fica concluída. Cliques repetidos não avançam duas fases.
- **Progresso:** pulada conta como resolvida (ver RN-03.4); cálculo em `packages/shared`.
- **Próxima melhor ação (RN-04):** primeira obrigatória pendente da fase atual; sem pendentes, concluir a fase. O Início destaca a jornada ativa com menor progresso.
- **Atividades:** tarefa concluída (uma vez por conclusão) e fase concluída.
- **Fora desta etapa:** tarefas próprias do usuário e tarefas sugeridas pela IA (RN-03.9) ficam para as Etapas 6 e 9.

## D-023 · Meu negócio e planejador

- **Data:** 2026-12-11 · **Status:** Aprovada (Etapa 6 autorizada pelo responsável).
- **Meu negócio** vira uma página de entrada com seis subpáginas: Perfil (nome, nicho e descrição do negócio; respostas do diagnóstico), Produtos, Fornecedores, Planejamento (metas, investimentos e decisões), Tarefas e Histórico.
- **Edição do diagnóstico depois de concluído** (`PUT /api/diagnostic/answers`, respostas completas): marketplaces só podem ser **acrescentados**; cada novo ganha sua jornada com as tarefas do template vigente. Remover um marketplace com jornada é recusado (409), para não perder progresso. Tudo numa transação.
- **Produtos:** situação (ideia, em validação, à venda, pausado, descontinuado), custo por unidade em centavos (opcional) e fornecedor opcional, que precisa ser do próprio usuário (senão 400). Excluir um fornecedor mantém os produtos, sem fornecedor. O campo `pricing` fica para a calculadora (Etapa 7).
- **Planejamento:** um único cadastro (`PlanItem`) com o tipo fixo após criado. O total de investimentos não cancelados é comparado ao capital informado no diagnóstico, com aviso quando passa. Decisões usam a data como "data da decisão" e a descrição como justificativa.
- **Tarefas (RN-10.1):** o quadro mostra as tarefas avulsas e as da **fase atual** de cada jornada em andamento, com filtro (todas, minhas, da jornada). Tarefas da jornada só podem ser marcadas (409 ao tentar editar texto) e não podem ser excluídas; as avulsas podem ser editadas e excluídas. Marcar continua passando pelas travas de fase da Etapa 5.
- **Histórico:** paginado (20 por página, cursor), do mais recente ao mais antigo. Novas atividades: produto cadastrado e decisão registrada.
- **Interface:** cadastro e edição no próprio lugar da lista (sem janelas sobrepostas), melhor no celular; exclusão pede confirmação.
- Sem dependências novas.

## D-024 · Calculadora de precificação e taxas

- **Data:** 2026-12-11 · **Status:** Aprovada (Etapa 7 autorizada pelo responsável).
- **Cálculo** em `packages/shared/src/pricing.ts`, exatamente as fórmulas do RN-07, em centavos e pontos-base. O preço sugerido é arredondado para cima no centavo; a parte percentual do custo é arredondada ao centavo mais próximo; a margem exibida é arredondada ao ponto-base. O custo do produto precisa ser maior que zero. Simulações: −10%, −5%, sugerido, +5%, +10% e um preço livre.
- **Perfis de taxa (RN-08):** cadastrados pelo usuário, com fonte e data obrigatórias; link opcional só `http(s)`; data de verificação não pode estar no futuro. Nenhum valor é fornecido pela plataforma. A interface sempre mostra "Taxa informada por você — verificada em DD/MM/AAAA".
- **Aviso de taxa antiga:** depois de **90 dias**, a sugestão do RN-08.4, aplicada provisoriamente numa constante (`FEE_PROFILE_STALE_DAYS`) até o responsável confirmar o prazo.
- **Cálculo salvo no produto** (`PUT /api/products/:id/pricing`): a API recalcula tudo; com perfil, valem os valores do perfil (do próprio usuário) e uma cópia da origem fica gravada, então excluir o perfil depois não apaga o registro. O JSON (`Product.pricing`, versão 1) é validado na leitura. Gera a atividade "Preço salvo".
- **Onde fica:** Ferramentas → Calculadora de preço e Taxas dos marketplaces. O gerador de anúncios continua "em breve".
- Sem migration e sem dependências novas.

## D-025 · Núcleo de IA em modo simulado (custo zero)

- **Data:** 2026-12-11 · **Status:** Aprovada. O responsável autorizou a integração **desde que o uso seja gratuito por enquanto**. Como a API da Anthropic não tem uso gratuito (toda chamada é cobrada), esta etapa não faz nenhuma chamada real.
- **Fornecedor simulado** (`apps/api/src/ai/providers/simulated.ts`): determinístico, sem rede e sem custo; respostas marcadas como "Modo simulado" e a interface avisa que não são geradas por IA. Implementa o mesmo contrato `LlmProvider` que o adaptador real vai usar.
- **Adaptador da Anthropic e a dependência `@anthropic-ai/sdk`:** ficam para quando o uso pago for aprovado (não faria sentido sem créditos). `AI_PROVIDER` aceita só `simulated` por enquanto; a chave nunca entra no repositório.
- **Pronto e testado:** chat com streaming (SSE), conversas e histórico (últimas 20 mensagens), prompt versionado (`strategist.v1`), contexto do usuário com orçamento e marcado como dados, registro de uso de toda chamada (inclusive falhas) e verificação de limite **antes** da chamada.
- **Limites (RN-11):** cada mensagem conta uma consulta; falhas não contam; mês civil no fuso de São Paulo; Pro só se ativo e dentro da validade. Valores **provisórios** e configuráveis (`AI_LIMIT_STRATEGIST_FREE=20`, `AI_LIMIT_STRATEGIST_PRO=300`) até os testes de custo. Mensagens simultâneas podem passar o limite em uma unidade (aceitável no MVP).
- **Pendentes até haver uso pago:** testes de custo, escolha dos modelos por papel e limites definitivos.
- **Dependência nova no frontend:** `react-markdown` 10.1.0 (já aprovada na D-017), sem HTML bruto.

## D-026 · Memória, ferramentas, propostas e análise inicial (modo simulado)

- **Data:** 2026-12-11 · **Status:** Aprovada (Etapa 9, ainda sem custo: fornecedor simulado da D-025).
- **Memória do negócio (RN-06):** até 30 fatos (300 caracteres cada) em `Business.memory`, editados só pelo usuário — direto em Meu negócio → Memória do negócio ou ao confirmar uma sugestão. Cada alteração trava a linha do negócio (`FOR UPDATE`). Os fatos entram no contexto do estrategista.
- **Ferramentas** (`apps/api/src/ai/tools/`): `calculate_pricing` (mesma fórmula da calculadora; taxas só do perfil do próprio usuário ou informadas na conversa), `propose_task` e `propose_business_update` (dados do negócio, produto, fornecedor, meta/investimento/decisão, fato). Entradas validadas com Zod; laço executado no servidor com no máximo 3 rodadas; uma consulta e um registro de uso por mensagem.
- **Propostas:** guardadas na mensagem do estrategista (`Message.metadata`) como pendentes; nada é gravado até o usuário confirmar. Ao confirmar, os dados passam pelos mesmos serviços (e regras) dos cadastros feitos à mão; tarefas ficam com origem IA; se aplicar falhar, a proposta volta a pendente. Confirmar/descartar duas vezes → 409. Gera atividade no histórico.
- **Resumo de conversas (RN-06.3):** quando há mais de 30 mensagens não resumidas, as mais antigas (todas menos as 20 recentes) são resumidas com o modelo `FAST` e o resumo vai no prompt seguinte. Falha no resumo não interrompe a conversa (uso registrado como falha). Não conta como consulta.
- **Análise inicial (RN-02.3):** gerada uma única vez depois do diagnóstico (no Início), guardada numa conversa `ONBOARDING` que não aparece na lista do chat. Saída estruturada validada com Zod; se falhar, 502 com mensagem amigável e dá para tentar de novo (RN-02.4). **Provisório:** até 5 tentativas por mês, para limitar custo quando a IA for paga. Não conta como consulta.
- **Comandos do modo simulado** (só para experimentar sem IA, não existem com a IA real): `/tarefa ...`, `/meta ...`, `/fato ...`, `/preco custo margem`.
- **Fora desta etapa:** extras de jornada do Pro e qualquer chamada real à IA (dependem do uso pago).

## D-027 · Gerador de anúncios (modo simulado)

- **Data:** 2026-12-11 · **Status:** Aprovada (Etapa 10, sem custo: fornecedor simulado da D-025).
- **Geração:** a partir de um produto cadastrado pelo usuário, do marketplace escolhido e de detalhes opcionais (até 1000 caracteres, não guardados). Contexto: produto, nicho, descrição do negócio e fatos da memória — só do usuário autenticado. Prompt versionado `listing.v1`; saída estruturada validada com Zod (`listingContentSchema`); saída inválida → 502 amigável, nada gravado, não conta no limite.
- **Sem especificações inventadas (RN-09.4):** o que faltar vem como `[preencher: ...]`; a tela destaca esses trechos e avisa quantos faltam. Limites de caracteres e regras dos marketplaces não são afirmados: a tela orienta conferir no portal (RN-09.3).
- **Versões (RN-09.5):** cada geração cria um `Listing` novo; versão = maior versão do mesmo produto e marketplace + 1 (linha do produto travada). Editar altera a versão aberta, sem criar outra. Excluir o produto mantém os anúncios, sem vínculo. Sem migration (usa o modelo existente).
- **Limite (RN-11):** cada geração com sucesso conta uma; **provisório e configurável:** `AI_LIMIT_LISTING_FREE=10`, `AI_LIMIT_LISTING_PRO=100`, até os testes de custo. Separado do limite do estrategista. Usa o papel de modelo `STRATEGIST`.
- **Interface:** Ferramentas → Gerador de anúncios (gerar e lista) e página do anúncio (copiar cada parte, escolher outro título, editar, excluir); atalho "Gerar anúncio" em cada produto.

## D-028 · Planos, LGPD e endurecimento (Etapa 11)

- **Data:** 2026-12-11 · **Status:** Aprovada. Limites de IA continuam provisórios (D-025, D-026, D-027) até os testes de custo; monitoramento de erros adiado (erros só no log do servidor).
- **Ativação manual do Pro** (D-006): script `pnpm admin:plan` (mostra, ativa por período mensal/anual com início e observação, ou volta ao Gratuito). Fim do período = +1 mês/ano (dia inexistente vira o último do mês). Plano vigente calculado num só lugar (`lib/plan.ts`). Em produção roda do build (`dist/scripts/plan.js`), sem `tsx`.
- **Exportação (RN-13.2):** `GET /api/account/export` devolve um JSON com todos os dados do usuário (conta, plano, diagnóstico, negócio, jornadas, tarefas, planejamento, produtos, fornecedores, taxas, anúncios, conversas e mensagens, histórico, uso de IA), sempre filtrado pelo usuário. Sem senha, sessões, tokens ou ids internos do usuário.
- **Exclusão da conta (RN-13.2):** recurso nativo do Better Auth (`/api/auth/delete-user`), **sempre com a senha** (hook recusa sem senha ou por link de e-mail). Remoção em cascata no banco; sessões encerradas.
- **Limite por minuto nas rotas de IA:** 10 requisições por minuto por usuário em cada rota que chama a IA (mensagem do estrategista, análise inicial, geração de anúncio), em memória (uma instância). Provisório. O limite diário de custo (RN-11.5) segue **[A DEFINIR]**.
- **Endurecimento:** corpo das requisições limitado a 100 KB (413); `Permissions-Policy` sem câmera, microfone, localização e pagamento, além do CSP, HSTS e demais cabeçalhos já existentes.
- **Termos e Privacidade:** rascunhos completos (serviço, sem vínculo com marketplaces, sem garantia de resultados, IA e fornecedores, cookies, direitos LGPD, retenção). Responsável, contato, foro e prazo de expiração de backups ficam **[A DEFINIR]**; revisão jurídica antes do lançamento.
- **Revisão de segurança** (resultado em `PROGRESS.md`): sem pendências críticas no código. Pendente de decisão: vulnerabilidade alta em dependência indireta do Prisma (`effect` ≤ 3.22.0, via `@prisma/config`, sem entrada do usuário) — recomendação: atualizar o Prisma quando houver versão corrigida ou aprovar um `pnpm.overrides`.

## Pendentes de aprovação

| Item                        | Recomendação                            | Motivo                   |
| --------------------------- | --------------------------------------- | ------------------------ |
| **Modelos de IA por papel** | Definir após testes de custo na Etapa 8 | Ver tabela abaixo        |
| **Monitoramento de erros**  | Decidir na Etapa 11                     | Fora das etapas iniciais |

### Candidatos de modelo (preços de referência por milhão de tokens, a confirmar na página oficial de preços da Anthropic antes dos testes)

| Modelo                                  | Entrada  | Saída     | Uso candidato                        |
| --------------------------------------- | -------- | --------- | ------------------------------------ |
| Claude Opus 5.5 (`claude-opus-5-5`)     | US$ 4,00 | US$ 20,00 | Estrategista (maior qualidade)       |
| Claude Sonnet 5.5 (`claude-sonnet-5-5`) | US$ 2,00 | US$ 10,00 | Estrategista / anúncios (equilíbrio) |
| Claude Haiku 5.5 (`claude-haiku-5-5`)   | US$ 0,10 | US$ 0,50  | Resumos e memória (papel `FAST`)     |

A escolha final será feita com base em testes de qualidade e custo por consulta, considerando o preço do Pro (R$ 29,90/mês), e registrada aqui.
