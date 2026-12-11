import { JOURNEY_PHASES, MARKETPLACE_ARTICLES, type JourneyPhase } from '@mgai/shared';
import { z } from 'zod';
import type { Marketplace } from '../../generated/prisma/enums';

/**
 * Templates da jornada (RN-03). Conteúdo v1 — RASCUNHO para revisão do responsável (RN-03.8).
 *
 * Regras do conteúdo: tarefas genéricas e verificáveis; nenhuma taxa, regra, prazo ou número
 * dos marketplaces. Quando uma regra da plataforma importa, a tarefa orienta a consultar a
 * fonte oficial. A jornada guarda a versão com que foi criada (RN-03.7): mudanças de conteúdo
 * entram como versão nova.
 */

const taskSchema = z.object({
  key: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(5).max(80),
  description: z.string().min(10).max(400),
  required: z.boolean(),
});

const phaseSchema = z.object({
  objective: z.string().min(10),
  explanation: z.string().min(10),
  tasks: z.array(taskSchema).min(1),
  recommendations: z.array(z.string().min(10)).min(1),
  completionCriteria: z.string().min(10),
});

export const journeyTemplateSchema = z.object({
  key: z.string(),
  version: z.number().int().positive(),
  phases: z.record(z.enum(JOURNEY_PHASES), phaseSchema),
});

export type JourneyTemplate = z.infer<typeof journeyTemplateSchema>;
export type PhaseTemplate = JourneyTemplate['phases'][JourneyPhase];

type Articles = (typeof MARKETPLACE_ARTICLES)[Marketplace];

/** Conteúdo v1, igual para os dois marketplaces, com o nome de cada um. */
function buildV1(key: string, mp: Articles): JourneyTemplate {
  const official = `na central de vendedores oficial ${mp.of}`;
  return {
    key,
    version: 1,
    phases: {
      DISCOVERY: {
        objective: 'Entender o seu ponto de partida e escolher uma direção.',
        explanation: `Antes de comprar qualquer produto, vale conhecer ${mp.the} como vendedor e reunir ideias do que vender, de acordo com seus nichos, seu tempo e seu capital.`,
        tasks: [
          {
            key: 'discovery-review-profile',
            title: 'Revisar o seu diagnóstico',
            description:
              'Confira em "Meu negócio" se as respostas do diagnóstico refletem a sua situação atual: capital, tempo, nichos e dificuldades.',
            required: true,
          },
          {
            key: 'discovery-product-ideas',
            title: 'Listar ideias de produtos',
            description:
              'Anote pelo menos 5 ideias de produtos ligados aos nichos que você escolheu. Prefira produtos que você conhece ou consegue explicar bem.',
            required: true,
          },
          {
            key: 'discovery-observe-listings',
            title: `Observar anúncios parecidos ${mp.in}`,
            description: `Procure ${mp.in} anúncios de produtos parecidos com as suas ideias. Anote os preços que encontrar e o que os anúncios destacam nas fotos e nas descrições.`,
            required: true,
          },
          {
            key: 'discovery-selling-rules',
            title: `Conhecer as regras para vender ${mp.in}`,
            description: `Leia ${official} as regras para vendedores e a lista de produtos proibidos ou restritos. Anote o que se aplica às suas ideias.`,
            required: true,
          },
          {
            key: 'discovery-weekly-schedule',
            title: 'Reservar horários fixos na semana',
            description:
              'Escolha dias e horários para trabalhar no negócio, de acordo com o tempo que você informou no diagnóstico.',
            required: false,
          },
        ],
        recommendations: [
          'Comece com poucas ideias e aprofunde-se nelas, em vez de tentar abraçar tudo.',
          'Anote suas observações: elas serão úteis no planejamento.',
        ],
        completionCriteria:
          'Você tem uma lista de ideias de produtos e conhece as regras básicas para vender no marketplace.',
      },
      PLANNING: {
        objective: 'Transformar as ideias em um plano viável.',
        explanation:
          'Nesta fase você escolhe os primeiros produtos e confere se eles dão lucro, considerando custos, taxas do marketplace e a margem que você deseja.',
        tasks: [
          {
            key: 'planning-choose-products',
            title: 'Escolher os primeiros produtos',
            description:
              'Escolha de 1 a 3 produtos da sua lista para começar. Considere o capital disponível e se você consegue comprar e enviar esses produtos.',
            required: true,
          },
          {
            key: 'planning-product-costs',
            title: 'Levantar os custos de cada produto',
            description:
              'Anote o custo de compra, da embalagem e do transporte até você, além de qualquer outro gasto por unidade.',
            required: true,
          },
          {
            key: 'planning-marketplace-fees',
            title: `Consultar as taxas ${mp.of}`,
            description: `Na página oficial de tarifas ${mp.of}, confira as taxas que se aplicam à categoria dos seus produtos. Anote os valores e a data da consulta: as taxas mudam com o tempo.`,
            required: true,
          },
          {
            key: 'planning-set-price',
            title: 'Definir o preço de venda',
            description:
              'Calcule um preço que cubra custos, taxas e a margem que você deseja. Se o preço ficar acima do que você observou no marketplace, reveja custos ou produto.',
            required: true,
          },
          {
            key: 'planning-initial-budget',
            title: 'Definir o orçamento inicial',
            description:
              'Decida quanto do capital disponível vai para o primeiro estoque e quanto fica guardado como reserva.',
            required: true,
          },
          {
            key: 'planning-first-month-goal',
            title: 'Definir uma meta para os primeiros 30 dias',
            description:
              'Escolha uma meta simples e mensurável, como publicar os anúncios ou fazer as primeiras vendas.',
            required: false,
          },
        ],
        recommendations: [
          'Use apenas taxas consultadas na fonte oficial, com a data da consulta.',
          'Não comprometa todo o capital no primeiro lote.',
        ],
        completionCriteria:
          'Os primeiros produtos estão escolhidos, com custos e taxas anotados, preço que deixa margem positiva e orçamento definido.',
      },
      BUILDING: {
        objective: 'Preparar tudo para começar a vender.',
        explanation: `Hora de garantir fornecedor, produto em mãos, conta de vendedor ${mp.in}, fotos e embalagem.`,
        tasks: [
          {
            key: 'building-suppliers',
            title: 'Encontrar e comparar fornecedores',
            description:
              'Compare pelo menos 2 fornecedores: preço, prazo de entrega, pedido mínimo e condições de troca. Se você já tem fornecedor, confirme essas condições.',
            required: true,
          },
          {
            key: 'building-sample',
            title: 'Avaliar uma amostra ou o primeiro lote',
            description:
              'Antes de comprar em quantidade, confira a qualidade do produto e se ele corresponde ao que será anunciado.',
            required: true,
          },
          {
            key: 'building-seller-account',
            title: `Criar e configurar a conta de vendedor ${mp.in}`,
            description: `Siga o passo a passo oficial ${mp.of} e complete os dados que a plataforma pedir.`,
            required: true,
          },
          {
            key: 'building-photos',
            title: 'Fotografar os produtos',
            description: `Faça fotos nítidas, com boa luz e de vários ângulos. Confira ${official} os requisitos de imagem.`,
            required: true,
          },
          {
            key: 'building-shipping',
            title: 'Definir embalagem e envio',
            description: `Escolha uma embalagem que proteja o produto e consulte ${official} as opções de envio disponíveis para a sua conta.`,
            required: true,
          },
          {
            key: 'building-stock-control',
            title: 'Organizar o estoque',
            description:
              'Defina um local para os produtos e uma forma simples de controlar as quantidades.',
            required: false,
          },
        ],
        recommendations: [
          'Guarde os contatos e as condições combinadas com cada fornecedor.',
          'Fotos reais e fiéis ao produto evitam devoluções e reclamações.',
        ],
        completionCriteria:
          'Você tem fornecedor, produto avaliado, conta de vendedor configurada, fotos e forma de envio definidas.',
      },
      LAUNCH: {
        objective: 'Publicar os primeiros anúncios e atender os primeiros pedidos.',
        explanation:
          'Nesta fase os produtos ficam à venda. O foco é publicar anúncios claros, responder rápido e cumprir o envio corretamente.',
        tasks: [
          {
            key: 'launch-write-listings',
            title: 'Escrever título e descrição dos anúncios',
            description:
              'Descreva o produto com as características reais: o que é, medidas, material, o que acompanha. Evite promessas que você não pode cumprir.',
            required: true,
          },
          {
            key: 'launch-publish',
            title: 'Publicar os primeiros anúncios',
            description: `Publique os anúncios ${mp.in} com preço, estoque e fotos conferidos.`,
            required: true,
          },
          {
            key: 'launch-review-as-buyer',
            title: 'Conferir os anúncios como comprador',
            description:
              'Abra seus anúncios como um comprador veria e confira preço, fotos, descrição, estoque e frete.',
            required: true,
          },
          {
            key: 'launch-answer-questions',
            title: 'Preparar respostas para dúvidas comuns',
            description:
              'Escreva respostas para as dúvidas mais prováveis (medidas, uso, prazo de envio) para responder com rapidez.',
            required: true,
          },
          {
            key: 'launch-first-order',
            title: 'Atender e enviar o primeiro pedido',
            description: `Siga o fluxo oficial de envio ${mp.of}, dentro do prazo indicado na própria plataforma.`,
            required: true,
          },
          {
            key: 'launch-lessons',
            title: 'Anotar o que aprendeu com a primeira venda',
            description:
              'Registre o que funcionou e o que pode melhorar no anúncio, no atendimento e no envio.',
            required: false,
          },
        ],
        recommendations: [
          'Responda perguntas o quanto antes: dúvida sem resposta costuma virar venda perdida.',
          'Confira o pedido antes de embalar para evitar erros de envio.',
        ],
        completionCriteria: 'Seus anúncios estão publicados e você atendeu o primeiro pedido.',
      },
      OPTIMIZATION: {
        objective: 'Melhorar os resultados com base no que já aconteceu.',
        explanation:
          'Com anúncios no ar, você passa a ter dados próprios. Use-os para ajustar preço, anúncios e atendimento.',
        tasks: [
          {
            key: 'optimization-track-results',
            title: 'Acompanhar os resultados dos anúncios',
            description: `Use os relatórios da sua conta ${mp.in} para ver visitas e vendas de cada anúncio.`,
            required: true,
          },
          {
            key: 'optimization-review-margins',
            title: 'Revisar preços e margens',
            description:
              'Atualize custos e taxas e confira se cada produto continua com margem positiva.',
            required: true,
          },
          {
            key: 'optimization-improve-listings',
            title: 'Melhorar os anúncios com menos resultado',
            description:
              'Teste novas fotos, título ou descrição nos anúncios com menos visitas ou vendas e compare depois.',
            required: true,
          },
          {
            key: 'optimization-reviews',
            title: 'Acompanhar avaliações e perguntas',
            description:
              'Leia as avaliações e perguntas recebidas e use-as para melhorar produto, anúncio e atendimento.',
            required: true,
          },
          {
            key: 'optimization-promotion-tools',
            title: `Conhecer as ferramentas de promoção ${mp.of}`,
            description: `Leia ${official} como funcionam as ferramentas de promoção e quanto custam antes de usar qualquer uma.`,
            required: false,
          },
        ],
        recommendations: [
          'Mude uma coisa de cada vez, para saber o que fez diferença.',
          'Decida com base nos seus próprios números, não em suposições.',
        ],
        completionCriteria:
          'Você acompanha os resultados, revisou margens e melhorou os anúncios com base nos dados.',
      },
      GROWTH: {
        objective: 'Crescer com segurança.',
        explanation:
          'Com uma rotina funcionando, é hora de ampliar o que dá certo: repor estoque, testar novos produtos e definir metas maiores.',
        tasks: [
          {
            key: 'growth-best-sellers',
            title: 'Identificar os produtos que mais vendem',
            description:
              'Use seus relatórios para ver quais produtos trazem mais vendas e mais margem.',
            required: true,
          },
          {
            key: 'growth-restock-plan',
            title: 'Planejar a reposição de estoque',
            description:
              'Defina quando e quanto repor dos produtos que vendem bem, considerando o prazo dos fornecedores.',
            required: true,
          },
          {
            key: 'growth-new-products',
            title: 'Avaliar novos produtos',
            description:
              'Repita o processo de descoberta e planejamento para escolher novos produtos para o catálogo.',
            required: true,
          },
          {
            key: 'growth-quarter-goals',
            title: 'Definir metas para os próximos 3 meses',
            description:
              'Escolha metas de vendas e de margem para os próximos meses, de acordo com seus resultados atuais.',
            required: true,
          },
          {
            key: 'growth-weekly-routine',
            title: 'Criar uma rotina semanal de gestão',
            description:
              'Reserve um momento por semana para revisar resultados, estoque, preços e pendências.',
            required: false,
          },
        ],
        recommendations: [
          'Cresça a partir do que já funciona, sem comprometer a reserva financeira.',
          'Revise periodicamente as taxas e regras do marketplace na fonte oficial.',
        ],
        completionCriteria:
          'Você conhece seus melhores produtos, tem plano de reposição, novos produtos avaliados e metas definidas.',
      },
    },
  };
}

const TEMPLATES: JourneyTemplate[] = [
  buildV1('shopee', MARKETPLACE_ARTICLES.SHOPEE),
  buildV1('mercado-livre', MARKETPLACE_ARTICLES.MERCADO_LIVRE),
];

/** Template vigente de cada marketplace (usado ao criar jornadas). */
export const CURRENT_JOURNEY_TEMPLATES: Record<Marketplace, { key: string; version: number }> = {
  SHOPEE: { key: 'shopee', version: 1 },
  MERCADO_LIVRE: { key: 'mercado-livre', version: 1 },
};

export function getTemplate(key: string, version: number): JourneyTemplate {
  const template = TEMPLATES.find((t) => t.key === key && t.version === version);
  if (!template) throw new Error(`Template de jornada não encontrado: ${key} v${version}`);
  return template;
}

export const ALL_TEMPLATES: readonly JourneyTemplate[] = TEMPLATES;

/** Tarefas do template, prontas para gravar numa jornada nova. */
export function templateTasks(template: JourneyTemplate) {
  return JOURNEY_PHASES.flatMap((phase) =>
    template.phases[phase].tasks.map((task, order) => ({
      phase,
      order,
      templateTaskKey: task.key,
      title: task.title,
      description: task.description,
      required: task.required,
      source: 'TEMPLATE' as const,
    })),
  );
}
