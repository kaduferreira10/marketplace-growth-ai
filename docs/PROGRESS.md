# Progresso do desenvolvimento

Última atualização: 2026-12-11

## Estado atual

**Etapa 11 — Planos, LGPD e endurecimento: concluída (aguardando revisão).** Próxima: Etapa 12 — Testes finais e lançamento.

## Etapas concluídas

| Etapa                             | Data       | Commit               | Resumo                                                                              |
| --------------------------------- | ---------- | -------------------- | ----------------------------------------------------------------------------------- |
| 0 — Documentação e decisões       | 2026-12-10 | `f651522`, `1a45ae3` | Documentos do projeto, decisões D-001 a D-016                                       |
| 1 — Fundação                      | 2026-12-10 | `8d0a609`            | Monorepo, ferramentas, CI, rota de saúde, página provisória                         |
| 2 — Banco de dados                | 2026-12-10 | `80bebef`            | Prisma 7, schema completo do MVP, isolamento, testes com banco real                 |
| 3 — Autenticação                  | 2026-12-10 | `b6346a0`, `ccf253f` | Better Auth, cadastro, login, e-mail, senha, sessão, telas de acesso                |
| 4 — Estrutura e diagnóstico       | 2026-12-11 | `47fb712`            | Navegação, diagnóstico com rascunho, perfil, negócio, jornadas, demo                |
| 5 — Jornada e dashboard           | 2026-12-11 | `48ce9f7`            | Templates v1, tarefas, progresso, fases, próxima ação, Início                       |
| 6 — Meu negócio e planejador      | 2026-12-11 | `6b4edd4`            | Perfil, produtos, fornecedores, metas, investimento, decisões, tarefas, histórico   |
| 7 — Calculadora de precificação   | 2026-12-11 | `3d2028c`            | Fórmulas RN-07, perfis de taxa com fonte e data, simulações, preço salvo no produto |
| 8 — Núcleo de IA (simulado)       | 2026-12-11 | `2d786b0`            | Chat com streaming, contexto, uso e limites; fornecedor simulado sem custo          |
| 9 — Memória e ferramentas         | 2026-12-11 | `6568672`            | Memória do negócio, ferramentas com propostas confirmadas, resumos, análise inicial |
| 10 — Gerador de anúncios          | 2026-12-11 | `20519cf`            | Anúncios por marketplace, validados, editáveis e versionados, com limite por plano  |
| 11 — Planos, LGPD e endurecimento | 2026-12-11 | _a registrar_        | Ativação do Pro, exportar/excluir conta, Termos e Privacidade, limites e cabeçalhos |

## Etapa 11 — Planos, LGPD e endurecimento

### Realizado

- **Ativação manual do Pro** (D-006, D-028): `pnpm admin:plan --email X --pro --period MONTHLY|ANNUAL [--start] [--notes]`, `--free` e consulta. Funciona também em produção a partir do build. Configurações mostra o plano, a validade do Pro e o uso do mês (consultas e gerações de anúncio).
- **LGPD:** em Configurações → Seus dados, **baixar meus dados** (JSON completo, sem segredos) e **excluir minha conta** com a senha (tudo apagado em cascata, sessão encerrada, aviso no login).
- **Termos de uso e Política de privacidade:** rascunhos completos, incluindo o envio de dados ao fornecedor de IA (RN-13.3) e o modo simulado; dados da empresa e contato **[A DEFINIR]**.
- **Endurecimento:** 10 requisições por minuto por usuário nas rotas de IA (provisório); corpo limitado a 100 KB; `Permissions-Policy`. Plano vigente calculado num só lugar.
- Sem migration e sem dependências novas. Documentação: D-028, comandos administrativos no `CLAUDE.md`.

### Revisão de segurança

| Item verificado                                                                                                                        | Resultado                    |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Todas as rotas de dados exigem sessão (`requireAuth`); rotas não acessam o Prisma                                                      | ✅                           |
| Consultas com `userId` (inclusive update/delete); consultas brutas só parametrizadas, sem `Unsafe`                                     | ✅                           |
| Sem `dangerouslySetInnerHTML`/`innerHTML`; Markdown sem HTML bruto; nada em `localStorage`                                             | ✅                           |
| Cookies de sessão `httpOnly`, `Secure` em HTTPS; CSRF por origem; CSP, HSTS, `nosniff`, `frame-ancestors 'none'`, `Permissions-Policy` | ✅                           |
| Erros sem detalhes internos; segredos só em variáveis de ambiente (gitleaks no CI)                                                     | ✅                           |
| Limites: login/cadastro/e-mails (Better Auth), rotas de IA por minuto e por mês, tamanho do corpo                                      | ✅                           |
| `pnpm audit --prod`: 1 alta em dependência indireta do Prisma (`effect`, só na leitura da configuração)                                | ⚠️ decisão pendente          |
| Limites em memória valem por instância; IP real atrás do proxy do Railway (D-020); limite diário de custo (RN-11.5)                    | ⏳ homologação / [A DEFINIR] |

### Testes realizados

| Verificação                                                                                                                                                                                                     | Resultado              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `pnpm test` — 163 testes (shared 37, api 126)                                                                                                                                                                   | ✅ passou              |
| Exportação: todos os dados de A, nada de B, sem hash da senha, tokens ou id do usuário; anexo `no-store`; 401 sem sessão                                                                                        | ✅                     |
| Exclusão: sem senha, senha vazia, errada ou por token → 400; com a senha: 0 linhas de A em 17 tabelas, B intacto, sessão de A encerrada                                                                         | ✅                     |
| Script do Pro: fim do período (inclusive 31/01 e 29/02), argumentos inválidos, ativar (app vê Pro e validade), vencido volta a Gratuito, voltar ao Gratuito, e-mail inexistente                                 | ✅                     |
| Limite por minuto: bloqueia acima do máximo, por usuário, `Retry-After`, libera na janela seguinte                                                                                                              | ✅                     |
| Corpo grande → 413; cabeçalhos de segurança presentes                                                                                                                                                           | ✅                     |
| **Mutação:** sem o filtro de usuário na exportação, ou sem a exigência de senha na exclusão, os testes falham                                                                                                   | ✅                     |
| Script em dev (`pnpm admin:plan`) e do build (`admin:plan:prod`) executados                                                                                                                                     | ✅                     |
| Navegador (iPhone 13): plano e uso, baixar dados (conteúdo conferido), senha errada, excluir, aviso no login, login recusado depois, Termos e Privacidade (12 verificações); E2E das Etapas 9 e 10 reexecutados | ✅                     |
| Sem rolagem lateral no celular; erros no console (fora os 400/401 esperados)                                                                                                                                    | ✅ nenhum              |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                                                                                                | ✅                     |
| CI desta etapa                                                                                                                                                                                                  | ⏳ executa após o push |

### Problemas pendentes

1. **Uso pago da IA:** adaptador real, testes de custo, modelos e limites definitivos (20/300, 10/100, 5 tentativas, 10 por minuto) e limite diário de custo.
2. **Dependência `effect` (alta, indireta do Prisma):** atualizar o Prisma quando corrigido ou aprovar `pnpm.overrides`.
3. **Termos e Privacidade:** responsável, contato, foro, prazo de backups e revisão jurídica.
4. Monitoramento de erros: adiado (D-028).
5. Prazo do aviso de taxa antiga (90 dias); revisão das jornadas v1; `docs/product-requirements.md` ausente; itens **[A DEFINIR]**.
6. Homologação: IP real no Railway (D-020), Resend, Neon.

## Etapa 10 — Gerador de anúncios (modo simulado)

### Realizado

- **Gerador de anúncios** (RN-09, D-027): a partir de um produto cadastrado, do marketplace e de detalhes opcionais, gera opções de título, descrição, características, benefícios, argumentos de venda, palavras-chave e diferenciação. Saída validada com Zod.
- **Sem especificações inventadas:** o que faltar vem como `[preencher: ...]`, destacado na tela com a contagem de trechos pendentes; orientação para conferir regras e limites no portal do marketplace.
- **Versões, edição e cópia:** cada geração é uma nova versão por produto e marketplace; página do anúncio com copiar por seção, escolher outro título, editar e excluir; atalho "Gerar anúncio" em Produtos.
- **Limite por plano:** cada geração com sucesso conta uma (provisório: 10 Gratuito, 100 Pro, configurável); falhas não contam; separado das consultas ao estrategista. Uso registrado (`LISTING`) e atividade "Anúncio gerado" no histórico.
- **API:** `GET /api/listings/usage`, `GET /api/listings?productId=`, `POST /api/listings/generate`, `GET/PUT/DELETE /api/listings/:id`.
- Refatorações: limites de IA genéricos por recurso (`quota`/`assertAllowed`), aviso de uso reutilizável (`components/ui/UsageNote`), validação de query (`queryParams`).
- Sem migration e sem dependências novas. `.env.example` com os limites de anúncio. Documentação: D-027.

### Testes realizados

| Verificação                                                                                                                                                                                                                                           | Resultado                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `pnpm test` — 154 testes (shared 37, api 117)                                                                                                                                                                                                         | ✅ passou                   |
| Geração: conteúdo validado, título = 1ª opção, versão 1 → 2 no mesmo marketplace, 1 no outro; dados enviados (produto, descrição, detalhes, marketplace) marcados como dados; uso e histórico                                                         | ✅                          |
| Limite: 3ª geração (limite de teste 2) → 429 **sem chamar a IA**; Pro libera; limite separado do estrategista                                                                                                                                         | ✅                          |
| Saída fora do formato: 502, nada gravado, não conta no limite, uso registrado como falha                                                                                                                                                              | ✅                          |
| Validação: marketplace inválido, detalhes longos, produto inexistente (404, sem chamar a IA); edição com título vazio ou item vazio → 400                                                                                                             | ✅                          |
| Edição, filtro por produto, produto excluído mantém o anúncio sem vínculo, exclusão                                                                                                                                                                   | ✅                          |
| **Acesso cruzado:** B não gera para o produto de A nem lê, edita ou exclui o anúncio de A (404); contexto de B sem dados de A                                                                                                                         | ✅                          |
| **Mutação:** sem o filtro de usuário no produto do contexto ou na edição, os testes falham                                                                                                                                                            | ✅                          |
| Navegador (iPhone 13): sem produto orienta cadastrar; atalho do produto; uso do mês; gerar; trechos destacados; copiar; escolher título; editar; lista; excluir; histórico; computador conferido (21 verificações). E2E das Etapas 8 e 9 reexecutados | ✅                          |
| Sem rolagem lateral no celular; erros no console                                                                                                                                                                                                      | ✅ nenhum                   |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                                                                                                                                      | ✅                          |
| CI desta etapa                                                                                                                                                                                                                                        | ✅ passou (run 48833569495) |

### Problemas pendentes

1. **Uso pago da IA:** adaptador real, testes de custo, modelos e limites definitivos (estrategista 20/300, anúncios 10/100, análise inicial 5 tentativas).
2. Prazo do aviso de taxa antiga (90 dias): provisório.
3. Revisão do conteúdo das jornadas v1; `docs/product-requirements.md` ausente; itens **[A DEFINIR]**.
4. Homologação: IP real no Railway (D-020), Resend, Neon.

## Etapa 9 — Memória e ferramentas (modo simulado)

### Realizado

- **Memória do negócio** (RN-06, D-026): fatos que o estrategista sempre considera (até 30). Tela em Meu negócio → Memória do negócio (adicionar, editar, excluir). API `GET /api/business/memory`, `POST /facts`, `PATCH/DELETE /facts/:id`.
- **Ferramentas do estrategista:** calcular preço (mesma fórmula da calculadora, só com taxas do cadastro do usuário ou informadas por ele), propor tarefa e propor alterações no negócio (dados do negócio, produto, fornecedor, meta, investimento, decisão, fato). Laço de ferramentas no servidor com no máximo 3 rodadas.
- **Propostas confirmadas pelo usuário:** cartões no chat com Confirmar/Descartar; nada é gravado sem confirmação; ao confirmar, valem as mesmas regras dos cadastros manuais; tarefas com origem IA; atividade no histórico. API `POST /api/strategist/messages/:messageId/proposals/:proposalId/accept|reject`.
- **Resumo de conversas longas** (RN-06.3) com o modelo rápido; o resumo vai no prompt seguinte.
- **Análise inicial** (RN-02.3) no Início, gerada uma única vez, com nova tentativa em caso de falha (até 5 por mês, provisório). API `GET/POST /api/strategist/initial-analysis`.
- **Modo simulado:** comandos `/tarefa`, `/meta`, `/fato` e `/preco` para experimentar as ferramentas sem IA (dica no chat vazio).
- Sem migration e sem dependências novas. Documentação: D-026.

### Testes realizados

| Verificação                                                                                                                                                                                                               | Resultado                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `pnpm test` — 145 testes (shared 35, api 110)                                                                                                                                                                             | ✅ passou                   |
| Memória: CRUD, validação, limite de 30 (409), sem diagnóstico (404/409); fatos entram no contexto                                                                                                                         | ✅                          |
| Propostas: nada gravado antes de confirmar; confirmar cria (tarefa com origem IA); 2ª confirmação/descartar → 409; descartar não grava; falha ao aplicar volta a pendente; histórico                                      | ✅                          |
| Laço de ferramentas: duas rodadas no fornecedor, um registro de uso; `calculate_pricing` com perfil próprio (R$ 33,34) e perfil de outro usuário recusado; entrada inválida; preço inviável                               | ✅                          |
| Resumo: dispara acima de 30 mensagens, usa o modelo rápido, resume só as antigas, vai no prompt seguinte, não repete                                                                                                      | ✅                          |
| Análise inicial: gerada uma vez; exige diagnóstico; saída inválida → 502 sem gravar; 6ª tentativa no mês → 429                                                                                                            | ✅                          |
| **Acesso cruzado:** B não altera/exclui fatos de A, não confirma/descarta propostas de A, não vê a análise de A (404)                                                                                                     | ✅                          |
| **Mutação:** sem o filtro de usuário no perfil de taxa da ferramenta ou na trava da proposta, os testes falham                                                                                                            | ✅                          |
| Navegador (iPhone 13): análise no Início, dica de comandos, cartão de proposta, confirmar, descartar, preço no chat, tarefa no planejador, memória (adicionar/excluir), histórico; computador conferido (16 verificações) | ✅                          |
| Sem rolagem lateral no celular; erros no console                                                                                                                                                                          | ✅ nenhum                   |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                                                                                                          | ✅                          |
| CI desta etapa                                                                                                                                                                                                            | ✅ passou (run 48830108676) |

### Problemas pendentes

1. **Uso pago da IA:** adaptador real, testes de custo, modelos e limites definitivos (incluindo as 5 tentativas da análise inicial).
2. Extras de jornada do Pro: dependem da IA paga.
3. Prazo do aviso de taxa antiga (90 dias) e limites 20/300: provisórios.
4. Revisão do conteúdo das jornadas v1; `docs/product-requirements.md` ausente; itens **[A DEFINIR]**.
5. Homologação: IP real no Railway (D-020), Resend, Neon.

## Etapa 8 — Núcleo de IA (modo simulado)

### Realizado

- **Custo zero** (D-025): a API da Anthropic não tem uso gratuito, então a etapa usa um **fornecedor simulado**, sem nenhuma chamada real. As respostas e a tela avisam que não são geradas por IA.
- **Camada de IA** em `apps/api/src/ai/`: contrato neutro `LlmProvider`, fornecedor simulado, modelos por papel vindos do ambiente, prompt versionado do estrategista (`strategist.v1`, com as proibições do RN-05), montagem do contexto só com os dados do usuário (perfil, jornadas e próxima tarefa, taxas cadastradas, produtos, fornecedores, planejamento) com orçamento de tamanho, e uso/limites.
- **Estrategista:** conversas (criar, listar, abrir, excluir), resposta em streaming, título pela primeira pergunta, histórico das últimas 20 mensagens.
- **Uso e limites:** toda chamada registra uso (inclusive falhas); o limite do plano é verificado **antes** de chamar a IA; cada mensagem conta uma consulta; falhas não contam; mês civil no fuso de São Paulo. Limites provisórios: 20 (Gratuito) e 300 (Pro), configuráveis.
- **API:** `GET /api/strategist/usage`; `GET/POST /api/strategist/conversations`; `GET/DELETE /api/strategist/conversations/:id`; `POST /api/strategist/conversations/:id/messages` (SSE).
- **Interface:** lista de conversas e chat mobile-first com campo fixo acima do menu, Enter para enviar, respostas em Markdown sem HTML bruto, consultas usadas no mês.
- Dependência nova: `react-markdown` 10.1.0 (aprovada na D-017). Sem migration. `.env.example` com as variáveis de IA.
- Documentação: D-025, `architecture.md`, nota no RN-11.

### Testes realizados

| Verificação                                                                                                                                                           | Resultado                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `pnpm test` — 133 testes (shared 35, api 98)                                                                                                                          | ✅ passou                   |
| Streaming em pedaços; mensagens gravadas; título; uso registrado (fornecedor, modelo do papel, tokens); histórico enviado na mensagem seguinte                        | ✅                          |
| Limite: a 4ª consulta (limite de teste 3) → 429 **sem chamar a IA** e sem gravar a pergunta; Pro ativo libera; Pro vencido volta ao Gratuito                          | ✅                          |
| Falha do fornecedor: aviso ao usuário, uso registrado como falha, não conta consulta, pergunta mantida                                                                | ✅                          |
| Mês civil em São Paulo (virada às 03:00 UTC)                                                                                                                          | ✅                          |
| **Contexto:** contém os dados de A (produto, custo, decisão, fase e próxima tarefa, "nenhuma taxa") e nada de B                                                       | ✅                          |
| **Acesso cruzado:** B não lê, exclui nem escreve na conversa de A (404); uso separado por usuário                                                                     | ✅                          |
| **Mutação:** sem a verificação de limite ou sem o filtro de usuário no contexto, os testes falham                                                                     | ✅                          |
| Variáveis de IA: só `simulated` aceito; limites numéricos validados                                                                                                   | ✅                          |
| Navegador (iPhone 13): aviso de simulado, uso do mês, nova conversa, streaming, Markdown, campo acima do menu, Enter, excluir; computador conferido (11 verificações) | ✅                          |
| Sem rolagem lateral no celular; erros no console                                                                                                                      | ✅ nenhum                   |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                                                      | ✅                          |
| CI desta etapa                                                                                                                                                        | ✅ passou (run 48812936427) |

### Problemas pendentes

1. **Uso pago da IA:** para respostas reais, é preciso aprovar gasto com a API da Anthropic. Então: adaptador real (`@anthropic-ai/sdk`), testes de custo, escolha dos modelos e limites definitivos.
2. **Prazo do aviso de taxa antiga:** 90 dias provisório (RN-08.4).
3. **Revisão do conteúdo das jornadas v1** (RN-03.8).
4. `docs/product-requirements.md` ausente; itens **[A DEFINIR]** em `business-rules.md`.
5. Homologação: IP real no Railway (D-020), Resend, Neon. Textos definitivos de Termos e Privacidade (Etapa 11).

## Etapa 7 — Calculadora de precificação

### Realizado

- **Cálculo** (D-024) em `packages/shared`: preço sugerido, custo total, lucro e margem pelas fórmulas do RN-07, em centavos e pontos-base; aviso quando impostos, taxa e margem somam 100% ou mais.
- **Calculadora** (Ferramentas): custos, taxa (de um perfil ou digitada), impostos e margem; resultado na hora; simulações (−10% a +10%) e um preço livre; explicação de margem e markup; aviso de que o resultado é estimado.
- **Taxas dos marketplaces:** perfis cadastrados por você com fonte, link opcional e data; a origem aparece sempre; aviso depois de 90 dias (prazo provisório).
- **Salvar no produto:** com o preço sugerido ou o testado; ficam registrados custos, margem e a origem da taxa. Produtos mostram o preço salvo e o link "Recalcular", que retoma o cálculo.
- **API:** `GET/POST/PATCH/DELETE /api/fee-profiles`; `GET /api/products/:id`; `PUT /api/products/:id/pricing`. Nova atividade: preço salvo.
- Componentes: `PercentField`; lista editável e datas movidas para `components/ui` e `lib`, usadas por Meu negócio e Ferramentas. Sem migration e sem dependências novas.
- Documentação: D-024, nota no RN-08.4.

### Testes realizados

| Verificação                                                                                                                                                                        | Resultado                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `pnpm test` — 124 testes (shared 35, api 89)                                                                                                                                       | ✅ passou                   |
| Fórmulas com exemplo calculado à mão (R$ 43,34), divisão exata, prejuízo e margem negativa, inviável, simulações                                                                   | ✅                          |
| 2.000 combinações: o sugerido cobre a margem e um centavo a menos não cobre                                                                                                        | ✅                          |
| **Mutação:** arredondamento comum no lugar de "para cima" → testes falham                                                                                                          | ✅                          |
| Percentuais no padrão brasileiro (12,5 → 1.250 pontos-base)                                                                                                                        | ✅                          |
| Perfis: fonte obrigatória, data no futuro, 100% e link não http(s) recusados                                                                                                       | ✅                          |
| Salvar no produto: perfil prevalece sobre taxa digitada; origem registrada e mantida após excluir o perfil; preço escolhido; inviável → 400; JSON desconhecido lido como null      | ✅                          |
| **Acesso cruzado:** B não lê, altera, exclui nem usa o perfil de A; não lê nem salva preço no produto de A                                                                         | ✅                          |
| **Mutação:** sem o filtro de usuário na busca do perfil, o teste de acesso cruzado falha                                                                                           | ✅                          |
| Navegador (iPhone 13): taxa com fonte e aviso, calculadora a partir do produto, R$ 43,34, preço testado, inviável, campo inválido, salvar, recalcular, histórico (19 verificações) | ✅                          |
| Sem rolagem lateral no celular; computador em duas colunas                                                                                                                         | ✅                          |
| Erros no console                                                                                                                                                                   | ✅ nenhum                   |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                                                                   | ✅                          |
| CI desta etapa                                                                                                                                                                     | ✅ passou (run 48794757600) |

### Problemas pendentes

1. **Prazo do aviso de taxa antiga:** 90 dias aplicado provisoriamente; confirme ou indique outro (RN-08.4).
2. **Revisão do conteúdo das jornadas v1** pelo responsável (RN-03.8).
3. `docs/product-requirements.md` ainda não está no repositório; demais itens **[A DEFINIR]** em `business-rules.md`.
4. Homologação: cabeçalho de IP real no Railway (D-020), Resend, Neon. Textos definitivos de Termos e Privacidade (Etapa 11).
5. Pacote do frontend acima do tamanho de aviso do Vite: dividir por rotas quando for conveniente.

## Etapa 6 — Meu negócio e planejador

### Realizado

- **Meu negócio** (D-023): página de entrada com Perfil, Produtos, Fornecedores, Planejamento, Tarefas e Histórico.
- **Perfil:** nome, nicho e descrição do negócio; edição das respostas do diagnóstico. Marketplace acrescentado ganha jornada; remover um com jornada é recusado.
- **Produtos:** situação, custo por unidade e fornecedor. **Fornecedores:** contato, onde encontrou, observações e quantos produtos estão ligados.
- **Planejamento:** metas (valor e data-alvo), investimentos (total planejado comparado ao capital, com aviso quando passa) e decisões (data e justificativa).
- **Tarefas:** tarefas avulsas (criar, editar, prazo, marcar, excluir) e as da fase atual de cada jornada no mesmo quadro, com filtro.
- **Histórico** completo, paginado. Novas atividades: produto cadastrado e decisão registrada.
- **API:** `GET/PATCH /api/business`; `GET/POST/PATCH/DELETE` em `/api/suppliers`, `/api/products`, `/api/plan-items` (filtro `kind`) e `/api/tasks` (filtro `scope`); `PUT /api/diagnostic/answers`; `GET /api/activities`. A antiga `PATCH /api/tasks/:id` passou para o módulo de tarefas e aceita título, descrição e prazo nas tarefas avulsas.
- Schemas compartilhados em `packages/shared/src/business.ts`. Componentes novos: `TextArea`, `SelectField`, `CheckButton` (também usado na jornada), lista editável. Sem migration e sem dependências novas.
- Documentação: D-023.

### Testes realizados

| Verificação                                                                                                                                                                                           | Resultado                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `pnpm test` — 107 testes (shared 25, api 82)                                                                                                                                                          | ✅ passou                                      |
| Negócio: lê e altera; texto vazio apaga; campos desconhecidos → 400; sem diagnóstico → 409                                                                                                            | ✅                                             |
| Edição do diagnóstico: marketplace novo cria jornada com tarefas; remover → 409 e nada muda (transação desfeita)                                                                                      | ✅                                             |
| Fornecedor e produto: cadastro, edição, exclusão; excluir fornecedor mantém o produto; custo negativo e fornecedor inexistente → 400                                                                  | ✅                                             |
| Planejamento: total de investimentos sem os cancelados, capital do perfil; tipo não muda; filtro inválido → 400                                                                                       | ✅                                             |
| Tarefas: avulsas e da fase atual com filtro; editar/excluir só avulsas (409/404 nas da jornada); atividade ao concluir                                                                                | ✅                                             |
| Histórico: páginas de 20, do mais recente ao mais antigo                                                                                                                                              | ✅                                             |
| **Acesso cruzado:** B não altera nem exclui fornecedor, produto, item do plano ou tarefa de A (404), não usa o fornecedor de A, não vê nada de A nas listas, totais e histórico (nem com cursor de A) | ✅                                             |
| **Mutação:** sem o filtro de usuário na alteração de produtos ou no total de investimentos, o teste de acesso cruzado falha                                                                           | ✅                                             |
| Navegador (iPhone 13): perfil, diagnóstico, fornecedor, produto, investimentos, decisão, meta, tarefas, filtro, histórico (24 verificações)                                                           | ✅                                             |
| Sem rolagem lateral no celular em todas as telas novas; computador conferido                                                                                                                          | ✅                                             |
| Erros no console                                                                                                                                                                                      | ✅ só o 409 esperado da remoção de marketplace |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                                                                                      | ✅                                             |
| CI desta etapa                                                                                                                                                                                        | ✅ passou (run 48771864853)                    |

### Problemas pendentes

1. **Revisão do conteúdo das jornadas v1** pelo responsável (RN-03.8).
2. Tarefas sugeridas pela IA (RN-03.9) e visão da memória do negócio (RN-06.4): Etapa 9.
3. `docs/product-requirements.md` ainda não está no repositório; itens **[A DEFINIR]** em `business-rules.md`.
4. Homologação: cabeçalho de IP real no Railway (D-020), Resend, Neon. Textos definitivos de Termos e Privacidade (Etapa 11).
5. Pacote do frontend passou do tamanho de aviso do Vite: dividir por rotas quando for conveniente.

## Etapa 5 — Jornada e dashboard

### Realizado

- **Templates v1** da Shopee e do Mercado Livre (D-022): seis fases com objetivo, explicação, 33 tarefas (24 obrigatórias), recomendações e critério de conclusão. **Rascunho aguardando sua revisão.**
- As tarefas são criadas junto com cada jornada, ao concluir o diagnóstico.
- **Minha jornada:** lista com progresso, fase atual e próximo passo; tela de cada jornada com as seis fases, tarefas (feita, pulada com confirmação, desfazer), progresso da fase e da jornada, critério de conclusão, recomendações e o botão "Concluir fase e avançar".
- Fases concluídas ficam travadas; tarefas de fases futuras podem ser marcadas como já feitas.
- **Próxima melhor ação** (RN-04) em cada jornada e, no Início, em destaque para a jornada mais atrasada.
- **Atividades:** tarefa concluída e fase concluída aparecem nas últimas atividades.
- **API:** `GET /api/journeys`, `GET /api/journeys/:id`, `POST /api/journeys/:id/complete-phase`, `PATCH /api/tasks/:id`; `/api/dashboard` com progresso, próxima ação e jornada em destaque.
- Cálculo de progresso e regras de conclusão de fase em `packages/shared`.
- **Migration** `20261211020000_task_template_unique` (índice único; não altera dados).
- Documentação: D-022, RN-03.4 (pulada conta como resolvida).

### Testes realizados

| Verificação                                                                                                                                                | Resultado                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `pnpm test` — 91 testes (shared 20, api 71)                                                                                                                | ✅ passou                                            |
| Templates válidos, chaves únicas, obrigatória em toda fase; sem números, percentuais ou valores no conteúdo                                                | ✅                                                   |
| Artigos corretos ("na Shopee", "no Mercado Livre") em todo o conteúdo                                                                                      | ✅                                                   |
| Progresso por fase e da jornada (ponderado), pulada conta como resolvida                                                                                   | ✅                                                   |
| Próxima ação = primeira obrigatória pendente da fase atual; sem pendentes, concluir a fase                                                                 | ✅                                                   |
| Concluir fase sem as obrigatórias → 409; com elas → próxima fase; a outra jornada não muda                                                                 | ✅                                                   |
| Cliques simultâneos em concluir não pulam duas fases                                                                                                       | ✅                                                   |
| Fase concluída travada (409); fase futura pode ser adiantada; seis fases → jornada concluída                                                               | ✅                                                   |
| Atividade de tarefa registrada uma vez, mesmo remarcando; atividade de fase                                                                                | ✅                                                   |
| **Acesso cruzado:** B não lê jornada, não altera tarefa nem avança fase de A (404)                                                                         | ✅                                                   |
| Jornada em destaque: menor progresso entre as ativas                                                                                                       | ✅                                                   |
| Navegador (iPhone 13): Início → jornada → marcar, cancelar e confirmar "pular" → concluir fase → travas → Início destaca o Mercado Livre (13 verificações) | ✅                                                   |
| Página sem rolagem lateral no celular (Início, Minha jornada, tela da jornada)                                                                             | ✅                                                   |
| Erros no console                                                                                                                                           | ✅ só o 404 esperado do teste de jornada inexistente |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                                           | ✅                                                   |
| CI desta etapa                                                                                                                                             | ✅ passou (run 48762167708)                          |

### Problemas pendentes

1. **Revisão do conteúdo das jornadas v1** pelo responsável (RN-03.8). Ajustes antes de usuários reais não exigem versão nova.
2. Tarefas próprias do usuário e sugeridas pela IA (RN-03.9): Etapas 6 e 9.
3. Jornadas criadas na Etapa 4 em bancos locais não têm tarefas (crie uma conta nova).
4. `docs/product-requirements.md` ainda não está no repositório; itens **[A DEFINIR]** em `business-rules.md`.
5. Homologação: cabeçalho de IP real no Railway (D-020), Resend, Neon. Textos definitivos de Termos e Privacidade (Etapa 11).
6. Pacote do frontend: avaliar divisão por rotas quando o app crescer.

## Próxima tarefa recomendada

**Etapa 12 — Testes finais e lançamento:** teste geral do fluxo completo, homologação (Railway, Neon, Resend), deploy **somente com autorização**, domínio e primeiros usuários (`docs/roadmap.md`). Antes do lançamento: decidir o uso pago da IA, revisar Termos e Privacidade e as jornadas v1.

## Etapa 4 — Estrutura do app e diagnóstico

### Realizado

- **Navegação** (D-021): seis seções; no celular, menu inferior com cinco e Configurações no topo; no computador, menu lateral com as seis e o botão Sair.
- **Diagnóstico inicial** (`/diagnostico`): as nove perguntas do Documento Mestre em oito passos, com barra de progresso, mensagens em português e respostas salvas a cada passo. Ao voltar, retoma no primeiro passo pendente. Obrigatório no primeiro acesso.
- **Conclusão** numa única transação: perfil empreendedor, negócio ("Meu negócio"), uma jornada por marketplace na fase Descoberta e o registro "Diagnóstico inicial concluído". Só pode ser feita uma vez (409 depois disso).
- **API:** `GET/PUT /api/diagnostic`, `POST /api/diagnostic/complete`, `GET /api/dashboard`; `/api/me` informa se o diagnóstico foi concluído.
- **Início:** saudação, marketplaces com a fase atual, espaço da próxima tarefa (Etapa 5), atalho do estrategista e últimas atividades.
- **Minha jornada:** as seis fases de cada marketplace, com a fase atual destacada.
- **Meu negócio:** respostas do diagnóstico (edição na Etapa 6). **Configurações:** dados da conta, plano, documentos e Sair. **Estrategista** e **Ferramentas:** apenas o que virá.
- **Compartilhado:** schemas do diagnóstico, fases da jornada e valores em reais (conversão para centavos e formatação) em `packages/shared`.
- **Migration** `20261211003114_diagnostic_draft`: respostas do perfil opcionais enquanto rascunho e novo campo `marketplaces`. Não apaga dados.
- **Dados de demonstração:** `pnpm db:seed` (somente desenvolvimento, banco local).
- Dependência nova: `lucide-react` 1.89.0 (aprovada na D-017).
- Documentação: D-021, `architecture.md`, `CLAUDE.md`, `README.md`.

### Testes realizados

| Verificação                                                                                                                       | Resultado                                       |
| --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `pnpm test` — 69 testes (shared 13, api 56)                                                                                       | ✅ passou                                       |
| Rascunho: salva respostas parciais, retoma, recusa valores inválidos e campos desconhecidos; tudo exige sessão (401)              | ✅                                              |
| Conclusão cria perfil, negócio, jornadas na Descoberta (uma por marketplace) e a atividade; respostas incompletas: nada           | ✅                                              |
| Concluir de novo ou alterar o rascunho depois → 409, sem alterar dados; três conclusões simultâneas → um só conjunto              | ✅                                              |
| **Acesso cruzado:** B não vê nem altera diagnóstico, negócio, jornadas ou atividades de A                                         | ✅                                              |
| **Teste do teste:** sem o filtro de usuário nas atividades, o teste de acesso cruzado falhou; código restaurado                   | ✅                                              |
| Listas compartilhadas (fases, marketplaces, experiência) iguais aos enums do banco                                                | ✅                                              |
| Valores em reais: "1.500", "1.500,50", "R$ 2.000,00"; formatos ambíguos recusados                                                 | ✅                                              |
| Dados de demonstração: criados uma vez, segunda execução não altera nada, recusados fora de desenvolvimento/banco local           | ✅                                              |
| Navegador (Playwright, iPhone 13): cadastro → diagnóstico interrompido e retomado → Início → seis seções → Sair (13 verificações) | ✅                                              |
| Navegador no computador: menu lateral                                                                                             | ✅                                              |
| Erros no console                                                                                                                  | ✅ nenhum (além dos 401 esperados de visitante) |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`                                                                  | ✅                                              |
| CI desta etapa                                                                                                                    | ✅ passou (run 48684293523)                     |

### Problemas pendentes

1. `docs/product-requirements.md` ainda não está no repositório.
2. Itens **[A DEFINIR]** em `business-rules.md`.
3. **Conteúdo dos templates da jornada** (fases, tarefas, critérios): preciso da sua revisão na Etapa 5 (RN-03.8).
4. Análise inicial da IA após o diagnóstico: Etapa 9. Modelos de IA: Etapa 8.
5. Homologação: cabeçalho de IP real no Railway (D-020), Resend, Neon.
6. Textos definitivos de Termos e Privacidade (Etapa 11).
7. Pacote do frontend com 517 kB (161 kB compactado): avaliar divisão por rotas quando o app crescer.
8. Testes de componentes do frontend: cobertos por enquanto pelo teste no navegador; avaliar quando houver mais lógica nas telas.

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
| CI desta etapa (`ccf253f`; 1º envio: falso positivo do gitleaks, corrigido)                                                     | ✅ passou                                          |

### Problemas pendentes

1. `docs/product-requirements.md` ainda não está no repositório.
2. Itens **[A DEFINIR]** em `business-rules.md` (limites numéricos, prazo de reverificação de taxas, ciclo de contagem de limites, limite diário de segurança).
3. Modelos de IA por papel: definir após testes de custo (Etapa 8).
4. **Homologação:** confirmar o cabeçalho de IP real do cliente no Railway e configurar o Better Auth (D-020); sem isso, o limite de tentativas fica compartilhado entre todos os usuários.
5. Resend: domínio de envio e chave, configurados direto no Railway (homologação).
6. Textos definitivos de Termos e Privacidade (Etapa 11, revisão do responsável).
7. Testes de componentes do frontend: avaliar na Etapa 4.
8. Neon ainda não configurado (homologação, Etapa 12).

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
