# Marketplace Growth AI

Plataforma SaaS que usa inteligência artificial para orientar empreendedores iniciantes a começar e desenvolver negócios na **Shopee** e no **Mercado Livre**, funcionando como um estrategista digital pessoal: diagnóstico, jornada por etapas, estrategista de IA com memória do negócio, gerador de anúncios, calculadora de precificação e planejador.

> **Status:** Etapa 1 — Fundação. Estrutura técnica pronta; funcionalidades do produto a partir das próximas etapas.

## Documentação

| Documento                                                    | Conteúdo                                                |
| ------------------------------------------------------------ | ------------------------------------------------------- |
| [CLAUDE.md](CLAUDE.md)                                       | Instruções permanentes de desenvolvimento               |
| [docs/product-requirements.md](docs/product-requirements.md) | Documento Mestre do Produto (referência funcional)      |
| [docs/MVP-SCOPE.md](docs/MVP-SCOPE.md)                       | Escopo do MVP (dentro e fora)                           |
| [docs/architecture.md](docs/architecture.md)                 | Arquitetura, modelo de dados e estrutura do repositório |
| [docs/business-rules.md](docs/business-rules.md)             | Regras de negócio                                       |
| [docs/decisions.md](docs/decisions.md)                       | Registro de decisões                                    |
| [docs/roadmap.md](docs/roadmap.md)                           | Etapas de desenvolvimento                               |
| [docs/PROGRESS.md](docs/PROGRESS.md)                         | Progresso e próxima tarefa                              |

## Stack

React · Vite · TypeScript · Tailwind CSS · TanStack Query · Hono (Node.js) · Zod · PostgreSQL (Neon) · Prisma · Better Auth · Resend · Claude API (via camada independente de fornecedor) · Vitest · pnpm workspaces.

## Como executar

Requisitos: Node.js 22+ e pnpm 10.

```bash
pnpm install
cp .env.example .env   # opcional nesta etapa
pnpm dev               # http://localhost:5173
```

Build e execução de produção local:

```bash
pnpm build
NODE_ENV=production pnpm start   # http://localhost:3000
```

Verificações: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`.

### Estrutura

```
apps/api         Hono (Node.js) — API e entrega do frontend em produção
apps/web         React + Vite + Tailwind — interface
packages/shared  Schemas Zod, tipos e constantes compartilhados
docs/            Documentação do produto e do projeto
```

## Segurança

Nunca versione arquivos `.env` nem chaves de API. Variáveis necessárias serão documentadas em `.env.example` (somente nomes, sem valores).
