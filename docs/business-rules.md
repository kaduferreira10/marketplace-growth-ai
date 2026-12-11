# Regras de negócio

Versão: 1.0 (Etapa 0) · Status: **aprovado em 2026-12-10**

Regras derivadas do Documento Mestre (`product-requirements.md`) e das decisões em `decisions.md`. Itens marcados **[A DEFINIR]** dependem de testes ou aprovação.

## RN-01 · Conta e acesso

1. Cadastro com nome, e-mail e senha, com aceite da política de privacidade e dos termos de uso.
2. E-mail deve ser verificado antes de usar o estrategista e as ferramentas de IA.
3. Recuperação de senha por link enviado por e-mail, com expiração.
4. Todo usuário novo recebe o plano **Gratuito**.
5. Cada usuário visualiza e altera **exclusivamente** os próprios dados.

## RN-02 · Diagnóstico inicial

1. Exibido no primeiro acesso, antes do dashboard. Pode ser retomado se interrompido.
2. Perguntas (Documento Mestre, módulo 2) — e somente elas:
   - experiência com vendas online;
   - marketplaces de interesse (Shopee e/ou Mercado Livre — ao menos um);
   - capital disponível para começar;
   - tempo disponível por semana;
   - objetivo de faturamento;
   - nichos de interesse;
   - se já possui produtos;
   - se já possui fornecedores;
   - principais dificuldades.
3. Ao concluir:
   - cria o `EntrepreneurProfile` e o `Business`;
   - cria uma `Journey` por marketplace selecionado, com as tarefas do template vigente;
   - define a fase inicial de cada jornada (RN-03.6);
   - gera **uma** análise inicial personalizada pela IA (perfil, pontos de atenção, primeiros passos), salva como primeira mensagem de uma conversa do tipo `ONBOARDING`.
4. Se a geração da análise falhar, o diagnóstico continua válido e a análise pode ser gerada novamente depois.
5. As respostas podem ser editadas depois em "Meu negócio".

## RN-03 · Jornada

1. Uma jornada **por marketplace**, independente (ex.: Planejamento na Shopee, Mercado Livre não iniciado).
2. Seis fases, nesta ordem: **Descoberta, Planejamento, Construção, Lançamento, Otimização, Crescimento**.
3. Cada fase tem, no template: objetivo, explicação, tarefas, recomendações e critérios de conclusão.
4. **Progresso da fase** = tarefas obrigatórias concluídas ÷ tarefas obrigatórias da fase. **Progresso da jornada** = média ponderada pelo número de tarefas obrigatórias. Tarefa pulada com confirmação conta como resolvida, para que uma fase pronta para concluir mostre 100% (D-022). Percentual arredondado para baixo.
5. **Conclusão da fase:** todas as tarefas obrigatórias com status `DONE` ou `SKIPPED` (pular exige confirmação do usuário). Ao concluir, a fase seguinte vira a atual.
6. **Fase inicial:** Descoberta por padrão. O usuário pode marcar tarefas como já realizadas (ex.: já possui produtos e fornecedores), o que permite avançar.
7. Templates são **versionados**. Uma jornada mantém a versão com que foi criada; migração para versões novas é decisão futura.
8. Conteúdo dos templates: tarefas **genéricas e verificáveis**, sem afirmar taxas, regras ou números dos marketplaces. Quando uma regra da plataforma for relevante, a tarefa orienta o usuário a consultá-la na fonte oficial. O conteúdo será revisado pelo responsável do produto antes da publicação.
9. A IA pode **propor** tarefas extras (origem `AI`); só entram na jornada após confirmação. O usuário pode criar tarefas próprias (origem `USER`).
10. Tarefas extras (IA ou usuário) não são obrigatórias por padrão e não bloqueiam a conclusão da fase.

## RN-04 · Próxima melhor ação

1. Regra determinística: para cada jornada ativa, a próxima ação é a **primeira tarefa obrigatória pendente da fase atual**, pela ordem do template.
2. O dashboard mostra a próxima ação de cada marketplace e destaca a da jornada mais atrasada (menor progresso).
3. Se não houver tarefa pendente, a próxima ação é avançar para a fase seguinte.
4. A IA pode explicar e contextualizar a próxima ação, mas não a escolhe no MVP.

## RN-05 · Estrategista de IA

1. Conhece: perfil, negócio, fase de cada jornada, tarefas pendentes, produtos, custos, fornecedores, metas, decisões, taxas cadastradas e fatos consolidados.
2. Personalidade: profissional, didático, estratégico, objetivo, proativo, realista e orientado a resultados. Explica conceitos sem presumir conhecimento técnico.
3. **Proibições:**
   - prometer faturamento, lucro ou sucesso;
   - inventar taxas, tendências, dados de demanda, vendas, concorrência ou informações de mercado;
   - apresentar regras dos marketplaces como certas sem fonte; deve orientar a confirmação no portal oficial.
4. Quando não tiver informação confiável, **informa a limitação**.
5. Pode **sugerir produtos e critérios de validação** (ex.: margem mínima, facilidade de envio, investimento inicial compatível), deixando claro que a validação de demanda cabe ao usuário.
6. Pode usar ferramentas (cálculo de preço, propostas de atualização, propostas de tarefa). Toda alteração de dados exige **confirmação** do usuário na interface.
7. Cada mensagem enviada pelo usuário conta como **uma consulta** para o limite do plano.
8. Um único estrategista; não há agentes autônomos executando tarefas em segundo plano.

## RN-06 · Memória contextual

1. Persistente e estruturada; não depende apenas do histórico bruto.
2. Fatos consolidados só são alterados por proposta confirmada ou edição direta do usuário.
3. Resumos de conversa são gerados automaticamente (não alteram dados do negócio) e não contam como consulta do usuário, mas seu custo é registrado.
4. O usuário pode visualizar e editar a memória do negócio em "Meu negócio".

## RN-07 · Calculadora de precificação

### Entradas

| Campo                            | Tipo                     | Observação                                |
| -------------------------------- | ------------------------ | ----------------------------------------- |
| Custo do produto                 | valor (R$)               | obrigatório                               |
| Frete suportado pelo vendedor    | valor (R$)               | padrão 0                                  |
| Embalagem                        | valor (R$)               | padrão 0                                  |
| Outros custos                    | valor (R$)               | padrão 0                                  |
| Impostos                         | % sobre o preço de venda | padrão 0; informado pelo usuário          |
| Taxa do marketplace — percentual | % sobre o preço de venda | do perfil de taxa selecionado ou digitada |
| Taxa do marketplace — fixa       | valor (R$) por venda     | do perfil de taxa selecionado ou digitada |
| Margem desejada                  | % sobre o preço de venda | obrigatório                               |

### Fórmulas

- **Custos fixos por unidade (C)** = custo do produto + frete + embalagem + outros custos + taxa fixa.
- **Percentuais sobre o preço (P)** = taxa percentual + impostos.
- **Margem desejada (M)** sobre o preço de venda.
- **Preço sugerido** = C ÷ (1 − P − M). Válido somente se P + M < 100%; caso contrário, a calculadora informa que a combinação é inviável.
- **Custo total** (para um preço de venda V) = C + V × P.
- **Lucro estimado** = V − custo total.
- **Margem percentual** = lucro estimado ÷ V.
- **Simulações:** tabela com o preço sugerido e variações (ex.: −10%, −5%, +5%, +10%) e um campo para o usuário testar um preço livre, cada linha com custo total, lucro e margem.

### Regras

1. Cálculos em centavos inteiros; percentuais em pontos-base; arredondamento do preço sugerido **para cima** no centavo.
2. "Margem" significa margem sobre o preço de venda (não markup). A interface explica a diferença.
3. A calculadora é **determinística**: não usa IA.
4. Resultados são estimativas; a interface informa que taxas e impostos devem ser confirmados pelo usuário.
5. O cálculo pode ser salvo em um produto, registrando as taxas usadas e a origem de cada uma.

## RN-08 · Taxas dos marketplaces

1. O usuário cadastra **perfis de taxa** por marketplace: nome, percentual, valor fixo, **fonte** (descrição e link opcional) e **data de verificação**.
2. A plataforma **não fornece valores predefinidos** no MVP.
3. A interface sempre mostra a origem: "Taxa informada por você — verificada em DD/MM/AAAA".
4. Perfis com data de verificação antiga exibem aviso para reconferir. **[A DEFINIR: prazo — sugestão 90 dias, aplicada provisoriamente (D-024)]**
5. Nunca apresentar um valor como "taxa oficial".
6. A IA usa apenas os perfis cadastrados; sem perfil, pede ao usuário que informe a taxa.

## RN-09 · Gerador de anúncios

1. Gera: títulos (opções), descrição, características, benefícios, argumentos de venda, palavras-chave e sugestões de diferenciação.
2. Considera o marketplace escolhido, o produto e o contexto do negócio.
3. Não afirma limites de caracteres, regras de categoria ou políticas da plataforma como fatos; quando relevantes, orienta a conferência no portal do marketplace.
4. Não inventa especificações do produto: usa apenas o que o usuário informou e sinaliza o que precisa ser preenchido.
5. Resultado salvo como `Listing`, editável e versionado. Cada geração conta como **uma geração de anúncio** no limite do plano.

## RN-10 · Planejador

1. Tarefas avulsas (sem jornada) e tarefas da jornada no mesmo quadro, com filtro.
2. Metas (`GOAL`) com valor e data-alvo opcionais.
3. Planejamento de investimento (`INVESTMENT`) com itens e valores; total planejado comparado ao capital disponível do perfil.
4. Registro de decisões (`DECISION`) com data e justificativa — alimenta a memória do estrategista.

## RN-11 · Planos e limites

| Recurso                         | Gratuito                                     | Pro                                                |
| ------------------------------- | -------------------------------------------- | -------------------------------------------------- |
| Diagnóstico inicial             | sim                                          | sim                                                |
| Jornada                         | básica (todas as fases, tarefas do template) | completa (inclui tarefas extras propostas pela IA) |
| Consultas ao estrategista / mês | **[A DEFINIR]**                              | **[A DEFINIR]**                                    |
| Gerações de anúncio / mês       | **[A DEFINIR]**                              | **[A DEFINIR]**                                    |
| Calculadora de precificação     | sim                                          | sim                                                |
| Planejador                      | sim                                          | sim                                                |
| Histórico de conversas          | **[A DEFINIR: ex. últimas N conversas]**     | completo                                           |

1. Preços experimentais do Pro: **R$ 29,90/mês** e **R$ 197,00/ano**.
2. Limites numéricos definidos **após testes de custo** com o modelo escolhido (Etapa 8), garantindo que o custo médio de IA de um usuário Pro caiba com folga no preço. Até lá, valores provisórios configuráveis (D-025; gerações de anúncio: D-027).
3. Limites contados por **mês civil** (fuso America/Sao_Paulo). **[A DEFINIR: mês civil ou ciclo a partir da ativação]**
4. Ao atingir o limite: a ação é bloqueada com mensagem clara e convite ao Pro; o restante do produto continua funcionando.
5. Limite de segurança diário de custo por usuário, independente do plano, para conter abuso. **[A DEFINIR valor]**
6. **Ativação do Pro:** manual, por script interno, registrando período (mensal/anual), início, fim e observação. Ao expirar, o usuário volta ao Gratuito sem perder dados.
7. Sem checkout ou cobrança automática no MVP.

## RN-12 · Histórico e atividades

1. Ações relevantes geram `ActivityLog`: diagnóstico concluído, fase concluída, tarefa concluída, produto criado, anúncio gerado, preço calculado e salvo, proposta da IA aceita, decisão registrada.
2. O dashboard mostra as últimas atividades; "Meu negócio" mostra o histórico completo.
3. O registro de atividades também serve como base para os indicadores de validação (Documento Mestre, seção 11), consultados por SQL — sem ferramenta de analytics no MVP.

## RN-13 · Privacidade e LGPD

1. Política de privacidade e termos de uso acessíveis antes do cadastro.
2. O usuário pode **exportar** seus dados (JSON) e **excluir** a conta, com remoção em cascata.
3. A política informa que mensagens e dados do negócio são enviados ao fornecedor de IA para gerar respostas.
4. Dados de demonstração são identificados como tal e nunca misturados com dados reais.
