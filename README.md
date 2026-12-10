# Marketplace Growth AI

Plataforma SaaS que usa inteligência artificial para orientar empreendedores iniciantes a começar e desenvolver negócios na **Shopee** e no **Mercado Livre**, funcionando como um estrategista digital pessoal: diagnóstico, jornada por etapas, estrategista de IA com memória do negócio, gerador de anúncios, calculadora de precificação e planejador.

> **Status:** Etapa 0 — documentação e arquitetura. Ainda não há código de aplicação.

## Documentação

| Documento | Conteúdo |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Instruções permanentes de desenvolvimento |
| [docs/product-requirements.md](docs/product-requirements.md) | Documento Mestre do Produto (referência funcional) |
| [docs/MVP-SCOPE.md](docs/MVP-SCOPE.md) | Escopo do MVP (dentro e fora) |
| [docs/architecture.md](docs/architecture.md) | Arquitetura, modelo de dados e estrutura do repositório |
| [docs/business-rules.md](docs/business-rules.md) | Regras de negócio |
| [docs/decisions.md](docs/decisions.md) | Registro de decisões |
| [docs/roadmap.md](docs/roadmap.md) | Etapas de desenvolvimento |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Progresso e próxima tarefa |

## Stack

React · Vite · TypeScript · Tailwind CSS · TanStack Query · Hono (Node.js) · Zod · PostgreSQL (Neon) · Prisma · Better Auth · Resend · Claude API (via camada independente de fornecedor) · Vitest · pnpm workspaces.

## Como executar

_Instruções serão adicionadas na Etapa 1 (Fundação)._

## Segurança

Nunca versione arquivos `.env` nem chaves de API. Variáveis necessárias serão documentadas em `.env.example` (somente nomes, sem valores).
