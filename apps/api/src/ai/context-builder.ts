import {
  formatBps,
  formatCents,
  JOURNEY_PHASE_LABELS,
  MARKETPLACE_LABELS,
  PLAN_ITEM_STATUS_LABELS,
  PRODUCT_STATUS_LABELS,
  SALES_EXPERIENCE_LABELS,
  type Marketplace,
} from '@mgai/shared';
import { formatDateOnly } from '../lib/dates';
import type { Database } from '../lib/prisma';
import type { UserId } from '../lib/user-scope';
import { parseMemory } from '../modules/memory/service';

/** Orçamento do bloco de contexto, em caracteres (≈ 3 mil tokens). */
export const CONTEXT_BUDGET_CHARS = 12_000;
const LIST_LIMIT = 15;

const ptDate = (d: Date) => formatDateOnly(d).split('-').reverse().join('/');

/**
 * Monta o contexto do estrategista só com dados do usuário autenticado (CLAUDE.md, seção 5).
 * Prioridade (architecture.md, seção 8): perfil → jornadas e próxima tarefa → dados do negócio.
 * Seções que não cabem no orçamento são cortadas a partir do fim.
 */
export async function buildStrategistContext(db: Database, userId: UserId): Promise<string> {
  const [profile, business, journeys, products, suppliers, planItems, feeProfiles] =
    await Promise.all([
      db.entrepreneurProfile.findUnique({ where: { userId } }),
      db.business.findUnique({
        where: { userId },
        select: { name: true, niche: true, description: true, memory: true },
      }),
      db.journey.findMany({
        where: { userId },
        select: {
          marketplace: true,
          currentPhase: true,
          completedAt: true,
          tasks: {
            where: { userId, status: { in: ['TODO', 'DOING'] }, required: true },
            select: { title: true, phase: true, order: true },
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { marketplace: 'asc' },
      }),
      db.product.findMany({
        where: { userId },
        select: { name: true, status: true, costCents: true, supplier: { select: { name: true } } },
        orderBy: { updatedAt: 'desc' },
        take: LIST_LIMIT,
      }),
      db.supplier.findMany({
        where: { userId },
        select: { name: true, channel: true },
        orderBy: { updatedAt: 'desc' },
        take: LIST_LIMIT,
      }),
      db.planItem.findMany({
        where: { userId, status: { not: 'CANCELED' } },
        select: {
          kind: true,
          title: true,
          description: true,
          amountCents: true,
          targetDate: true,
          status: true,
        },
        orderBy: { createdAt: 'desc' },
        take: LIST_LIMIT * 2,
      }),
      db.feeProfile.findMany({
        where: { userId },
        select: {
          marketplace: true,
          name: true,
          percentFeeBps: true,
          fixedFeeCents: true,
          verifiedAt: true,
        },
        orderBy: { marketplace: 'asc' },
      }),
    ]);

  const sections: string[] = [];

  if (business) {
    sections.push(
      [
        `Negócio: ${business.name}`,
        business.niche && `Nicho principal: ${business.niche}`,
        business.description && `Descrição: ${business.description}`,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }

  if (profile?.completedAt) {
    sections.push(
      [
        'Perfil (diagnóstico):',
        profile.salesExperience &&
          `- Experiência: ${SALES_EXPERIENCE_LABELS[profile.salesExperience]}`,
        profile.capitalAvailableCents !== null &&
          `- Capital disponível para começar: ${formatCents(profile.capitalAvailableCents)}`,
        profile.hoursPerWeek !== null && `- Tempo por semana: ${profile.hoursPerWeek} h`,
        profile.revenueGoalCents !== null &&
          `- Objetivo de faturamento mensal: ${formatCents(profile.revenueGoalCents)}`,
        profile.nichesOfInterest.length > 0 &&
          `- Nichos de interesse: ${profile.nichesOfInterest.join(', ')}`,
        profile.hasProducts !== null && `- Já tem produtos: ${profile.hasProducts ? 'sim' : 'não'}`,
        profile.hasSuppliers !== null &&
          `- Já tem fornecedores: ${profile.hasSuppliers ? 'sim' : 'não'}`,
        profile.mainDifficulties.length > 0 &&
          `- Principais dificuldades: ${profile.mainDifficulties.join(', ')}`,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }

  // Fatos consolidados (RN-06): só os que o usuário escreveu ou confirmou.
  const facts = business ? parseMemory(business.memory).facts : [];
  if (facts.length > 0) {
    sections.push(
      [
        'Memória do negócio (fatos confirmados pelo usuário):',
        ...facts.map((f) => `- ${f.text}`),
      ].join('\n'),
    );
  }

  if (journeys.length > 0) {
    sections.push(
      [
        'Jornadas:',
        ...journeys.map((j) => {
          const label = MARKETPLACE_LABELS[j.marketplace];
          if (j.completedAt) return `- ${label}: jornada concluída`;
          const next = j.tasks.find((t) => t.phase === j.currentPhase);
          return `- ${label}: fase ${JOURNEY_PHASE_LABELS[j.currentPhase]}${next ? `; próxima tarefa: ${next.title}` : '; pronta para concluir a fase'}`;
        }),
      ].join('\n'),
    );
  }

  sections.push(
    feeProfiles.length > 0
      ? [
          'Taxas cadastradas pelo usuário (use só estas; informadas por ele):',
          ...feeProfiles.map(
            (f) =>
              `- ${MARKETPLACE_LABELS[f.marketplace]} · ${f.name}: ${formatBps(f.percentFeeBps)}` +
              `${f.fixedFeeCents > 0 ? ` + ${formatCents(f.fixedFeeCents)} por venda` : ''} (verificada em ${ptDate(f.verifiedAt)})`,
          ),
        ].join('\n')
      : 'Taxas cadastradas: nenhuma. Não informe valores de taxa; peça ao usuário a taxa que ele conferiu.',
  );

  if (products.length > 0) {
    sections.push(
      [
        'Produtos:',
        ...products.map(
          (p) =>
            `- ${p.name} (${PRODUCT_STATUS_LABELS[p.status]})` +
            `${p.costCents !== null ? `, custo ${formatCents(p.costCents)}` : ''}` +
            `${p.supplier ? `, fornecedor ${p.supplier.name}` : ''}`,
        ),
      ].join('\n'),
    );
  }

  if (suppliers.length > 0) {
    sections.push(
      [
        'Fornecedores:',
        ...suppliers.map((s) => `- ${s.name}${s.channel ? ` (${s.channel})` : ''}`),
      ].join('\n'),
    );
  }

  const kindLabel = { GOAL: 'Meta', INVESTMENT: 'Investimento', DECISION: 'Decisão' } as const;
  if (planItems.length > 0) {
    sections.push(
      [
        'Planejamento:',
        ...planItems.map(
          (i) =>
            `- ${kindLabel[i.kind]}: ${i.title}` +
            `${i.amountCents !== null ? `, ${formatCents(i.amountCents)}` : ''}` +
            `${i.targetDate ? `, ${ptDate(i.targetDate)}` : ''}` +
            `${i.kind !== 'DECISION' ? ` (${PLAN_ITEM_STATUS_LABELS[i.status].toLowerCase()})` : ''}` +
            `${i.kind === 'DECISION' && i.description ? ` — motivo: ${i.description}` : ''}`,
        ),
      ].join('\n'),
    );
  }

  // Orçamento: mantém as seções em ordem de prioridade enquanto couberem.
  const kept: string[] = [];
  let used = 0;
  for (const section of sections) {
    const size = section.length + 2;
    if (used + size > CONTEXT_BUDGET_CHARS) break;
    kept.push(section);
    used += size;
  }
  return kept.join('\n\n');
}

/**
 * Dados para o gerador de anúncios (RN-09.2): produto, marketplace e contexto do negócio,
 * só do usuário autenticado. Devolve null se o produto não for dele.
 */
export async function buildListingInput(
  db: Database,
  userId: UserId,
  productId: string,
  marketplace: Marketplace,
  notes?: string,
) {
  const [product, business] = await Promise.all([
    db.product.findFirst({
      where: { id: productId, userId },
      select: { id: true, name: true, description: true },
    }),
    db.business.findUnique({
      where: { userId },
      select: { name: true, niche: true, description: true, memory: true },
    }),
  ]);
  if (!product) return null;
  const facts = business ? parseMemory(business.memory).facts : [];
  const lines = [
    `Marketplace: ${MARKETPLACE_LABELS[marketplace]}`,
    `Produto: ${product.name}`,
    `Descrição informada pelo usuário: ${product.description ?? 'não informada'}`,
    `Detalhes adicionais do usuário: ${notes ?? 'nenhum'}`,
    business?.niche ? `Nicho do negócio: ${business.niche}` : null,
    business?.description ? `Sobre o negócio: ${business.description}` : null,
    facts.length > 0 ? `Fatos do negócio:\n${facts.map((f) => `- ${f.text}`).join('\n')}` : null,
  ];
  return { product, text: lines.filter(Boolean).join('\n') };
}
