# Escopo do MVP

Este documento é o contrato de escopo da primeira versão. O que não está em "Dentro do MVP" **não** deve ser implementado sem aprovação registrada em `decisions.md`. Ideias novas vão para a seção "Backlog pós-MVP" de `roadmap.md`.

Referência: Documento Mestre, seção 9, e decisões aprovadas em `decisions.md`.

## Dentro do MVP

| #   | Funcionalidade                 | Detalhamento do MVP                                                                                                             |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Cadastro e login               | E-mail e senha, verificação de e-mail, recuperação de senha (Resend), logout.                                                   |
| 2   | Diagnóstico inicial            | Perguntas do Documento Mestre (módulo 2). Gera perfil, jornadas e uma análise inicial da IA.                                    |
| 3   | Seleção dos marketplaces       | Shopee e/ou Mercado Livre. Cada marketplace selecionado cria uma jornada.                                                       |
| 4   | Dashboard                      | Saudação, resumo do negócio, marketplaces, progresso, próxima tarefa, atalho ao estrategista e ferramentas, últimas atividades. |
| 5   | Jornada personalizada          | 6 fases por marketplace, baseadas em templates versionados; a IA pode sugerir tarefas extras mediante confirmação.              |
| 6   | Estrategista de IA             | Chat com streaming, contexto do negócio, ferramentas limitadas, propostas de atualização com confirmação.                       |
| 7   | Memória estruturada do negócio | Dados estruturados + fatos consolidados + resumo das conversas. Sem banco vetorial.                                             |
| 8   | Gerador de anúncios            | Títulos, descrição, características, benefícios, argumentos, palavras-chave e diferenciação, por marketplace.                   |
| 9   | Calculadora de precificação    | Campos e resultados do Documento Mestre (5.2); taxas cadastradas pelo usuário com fonte e data.                                 |
| 10  | Planejador                     | Tarefas, metas, planejamento de investimento, registro de decisões.                                                             |
| 11  | Persistência                   | Todos os dados do usuário salvos no PostgreSQL.                                                                                 |
| 12  | Controle de uso da IA          | Registro de consumo e limites por plano (Gratuito e Pro).                                                                       |
| 13  | Layout responsivo              | Mobile-first.                                                                                                                   |
| 14  | Meu negócio                    | Perfil comercial, marketplaces, produtos, custos, fornecedores, objetivos, planejamento, histórico.                             |
| 15  | Planos e permissões            | Gratuito e Pro, com **ativação manual** do Pro. Sem checkout.                                                                   |
| 16  | Configurações e LGPD           | Dados da conta, exclusão de conta, exportação de dados, política de privacidade e termos de uso.                                |

## Premissas do MVP

- **Um negócio por usuário**, com uma jornada para cada marketplace selecionado.
- **Marketplaces:** apenas Shopee e Mercado Livre.
- **Um único estrategista** (sem múltiplos agentes autônomos).
- **Sem banco vetorial.**
- O estrategista pode **sugerir produtos e critérios de validação**, mas nunca inventa dados de demanda, vendas, tendências ou concorrência.
- Taxas dos marketplaces são **informadas pelo usuário**, com fonte e data de verificação; nunca apresentadas como oficiais sem verificação.

## Fora do MVP

- Integração direta com Shopee ou Mercado Livre.
- Pesquisa automatizada de produtos com dados reais.
- Automação de anúncios e de campanhas publicitárias.
- Gestão de pedidos e gestão avançada de estoque.
- Monitoramento automático de concorrentes.
- Importação automática de vendas.
- Aplicativo mobile nativo.
- Múltiplos agentes autônomos.
- Integrações complexas com fornecedores.
- **Checkout, gateway de pagamento e cobrança recorrente.**
- Múltiplos negócios por usuário.
- Painel administrativo com interface gráfica (a ativação do Pro é feita por script interno).
- Tabela de taxas de referência mantida pela plataforma.
- Login social (Google etc.).
- Banco vetorial / busca semântica.
