# Roadmap de desenvolvimento

Versão: 1.0 (Etapa 0) · Status: **aprovado em 2026-12-10**

Cada etapa é pequena, testável e deixa o projeto executável. Nenhuma etapa começa sem a anterior concluída e registrada em `PROGRESS.md`. Deploys só com autorização.

## Correspondência com o Documento Mestre

| Fase do Documento Mestre | Etapas                                         |
| ------------------------ | ---------------------------------------------- |
| 1 — Planejamento         | 0                                              |
| 2 — Fundação             | 1, 2, 3                                        |
| 3 — Interface            | 4, 5, 6                                        |
| 4 — Inteligência         | 8, 9                                           |
| 5 — Ferramentas          | 7, 10                                          |
| 6 — Testes               | 11, 12 (e testes contínuos em todas as etapas) |
| 7 — Lançamento           | 12                                             |

A calculadora (Etapa 7) vem antes da IA: entrega valor sem custo de IA, é determinística e depois é reaproveitada como ferramenta do estrategista.

## Etapas

| #   | Etapa                              | Entregas                                                                                                                                                                                                    | Critério de conclusão                                                                         |
| --- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 0   | **Documentação e decisões**        | Documento Mestre no repositório; CLAUDE.md, README e documentos de `docs/`                                                                                                                                  | Documentação revisada e aprovada                                                              |
| 1   | **Fundação**                       | Monorepo pnpm, TypeScript estrito, lint/format, Vitest, CI, `.env.example`, `.gitignore`, rota `/api/health`, página inicial vazia servida pelo Hono, design system mínimo                                  | `pnpm dev`, `pnpm test`, `pnpm build` e CI passando                                           |
| 2   | **Banco de dados**                 | Prisma 7, conexão Neon (branches dev/test), schema inicial, migrations, seed de demonstração identificado                                                                                                   | Migrations aplicadas em dev e test; testes de repositório passando                            |
| 3   | **Autenticação**                   | Better Auth, cadastro, login, logout, verificação de e-mail e recuperação de senha (Resend), middleware de sessão, rotas protegidas, telas de autenticação                                                  | Testes de fluxo de autenticação e de rotas protegidas passando                                |
| 4   | **Estrutura do app e diagnóstico** | Layout mobile-first e navegação (6 seções), diagnóstico inicial, criação de perfil, negócio e jornadas por marketplace                                                                                      | Diagnóstico completo cria os dados corretos; testes de isolamento                             |
| 5   | **Jornada e dashboard**            | Templates v1 (Shopee e Mercado Livre), telas da jornada, progresso, conclusão de fase, próxima melhor ação, dashboard, registro de atividades                                                               | Regras RN-03 e RN-04 testadas; conteúdo dos templates revisado                                |
| 6   | **Meu negócio e planejador**       | Perfil comercial, produtos, custos, fornecedores, metas, investimento, decisões, tarefas avulsas, histórico                                                                                                 | CRUDs com testes de acesso cruzado                                                            |
| 7   | **Calculadora de precificação**    | Cálculo em `packages/shared`, perfis de taxa com fonte e data, simulações, salvar no produto                                                                                                                | Testes unitários das fórmulas (RN-07) e casos inviáveis                                       |
| 8   | **Núcleo de IA**                   | Interface `LlmProvider`, adaptador Anthropic, chat com streaming, montagem de contexto, registro de uso, verificação de limites, testes de custo e escolha dos modelos                                      | Chat funcional; uso registrado; limite bloqueia corretamente; relatório de custo por consulta |
| 9   | **Memória e ferramentas**          | Resumos de conversa, fatos consolidados, ferramentas com propostas e confirmação, análise inicial do diagnóstico                                                                                            | Propostas só aplicadas após confirmação; testes de contexto sem vazamento entre usuários      |
| 10  | **Gerador de anúncios**            | Geração estruturada por marketplace, edição, versões, limite por plano                                                                                                                                      | Saída validada por schema; limite respeitado                                                  |
| 11  | **Planos, LGPD e endurecimento**   | Planos e limites finais, script de ativação manual do Pro, exportação e exclusão de conta, política de privacidade e termos, rate limit, headers de segurança, revisão de segurança, monitoramento de erros | Revisão de segurança sem pendências críticas                                                  |
| 12  | **Testes finais e lançamento**     | Teste geral (persistência, responsividade, fluxo completo), homologação, deploy autorizado, domínio, primeiros usuários                                                                                     | Fluxo completo validado em homologação; deploy aprovado                                       |

## Backlog pós-MVP (avaliar após validação comercial)

- Gateway de pagamento e cobrança recorrente.
- Tabela de taxas de referência mantida pela plataforma (com painel administrativo).
- Painel administrativo.
- Login social.
- Múltiplos negócios por usuário.
- Integrações oficiais com Shopee e Mercado Livre.
- Pesquisa de produtos com dados reais.
- Busca semântica na memória (pgvector), se houver necessidade medida.
- Aplicativo mobile nativo.
