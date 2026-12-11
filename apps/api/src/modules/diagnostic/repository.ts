import type { DiagnosticAnswers, DiagnosticDraft, Marketplace } from '@mgai/shared';
import type { Database } from '../../lib/prisma';
import type { UserId } from '../../lib/user-scope';
import { CURRENT_JOURNEY_TEMPLATES, getTemplate, templateTasks } from '../journey/templates';

/** Nome inicial do negócio: o diagnóstico não pergunta (RN-02); o usuário altera em "Meu negócio". */
export const DEFAULT_BUSINESS_NAME = 'Meu negócio';

const answerFields = {
  salesExperience: true,
  marketplaces: true,
  capitalAvailableCents: true,
  hoursPerWeek: true,
  revenueGoalCents: true,
  nichesOfInterest: true,
  hasProducts: true,
  hasSuppliers: true,
  mainDifficulties: true,
  completedAt: true,
} as const;

/** Cria o perfil vazio se ainda não existir (atômico: ON CONFLICT DO NOTHING). */
function ensureProfile(client: Pick<Database, 'entrepreneurProfile'>, userId: UserId) {
  return client.entrepreneurProfile.createMany({ data: [{ userId }], skipDuplicates: true });
}

type Tx = Parameters<Parameters<Database['$transaction']>[0]>[0];

/** Uma jornada por marketplace, com as tarefas do template vigente (RN-03.6, RN-03.7). */
async function createJourneys(
  tx: Tx,
  userId: UserId,
  businessId: string,
  marketplaces: Marketplace[],
) {
  const journeys = await tx.journey.createManyAndReturn({
    data: marketplaces.map((marketplace) => ({
      userId,
      businessId,
      marketplace,
      templateKey: CURRENT_JOURNEY_TEMPLATES[marketplace].key,
      templateVersion: CURRENT_JOURNEY_TEMPLATES[marketplace].version,
      // Fase inicial: Descoberta — padrão do schema.
    })),
    skipDuplicates: true,
    select: { id: true, templateKey: true, templateVersion: true },
  });
  await tx.task.createMany({
    data: journeys.flatMap((journey) =>
      templateTasks(getTemplate(journey.templateKey, journey.templateVersion)).map((task) => ({
        ...task,
        userId,
        journeyId: journey.id,
      })),
    ),
    skipDuplicates: true,
  });
}

export function createDiagnosticRepository(db: Database) {
  return {
    async find(userId: UserId) {
      return db.entrepreneurProfile.findUnique({ where: { userId }, select: answerFields });
    },

    /** Salva o rascunho. Retorna false se o diagnóstico já foi concluído. */
    async saveDraft(userId: UserId, draft: DiagnosticDraft): Promise<boolean> {
      await ensureProfile(db, userId);
      const updated = await db.entrepreneurProfile.updateMany({
        where: { userId, completedAt: null },
        data: draft,
      });
      return updated.count > 0;
    },

    /**
     * Conclui o diagnóstico numa única transação: perfil, negócio, uma jornada por marketplace
     * (com as tarefas do template) e registro de atividade. Retorna false se já estava concluído (nada é alterado).
     */
    async complete(userId: UserId, answers: DiagnosticAnswers): Promise<boolean> {
      return db.$transaction(async (tx) => {
        await ensureProfile(tx, userId);
        // Só conclui se ainda não estava concluído; a linha fica travada até o fim da transação,
        // então duas conclusões simultâneas não criam dados duplicados.
        const done = await tx.entrepreneurProfile.updateMany({
          where: { userId, completedAt: null },
          data: { ...answers, completedAt: new Date() },
        });
        if (done.count === 0) return false;

        const business = await tx.business.upsert({
          where: { userId },
          create: { userId, name: DEFAULT_BUSINESS_NAME },
          update: {},
        });
        await createJourneys(tx, userId, business.id, answers.marketplaces);
        await tx.activityLog.create({
          data: {
            userId,
            type: 'DIAGNOSTIC_COMPLETED',
            entityType: 'Business',
            entityId: business.id,
            summary: 'Diagnóstico inicial concluído.',
          },
        });
        return true;
      });
    },

    /**
     * Ajusta as respostas depois de concluído (RN-02, "Meu negócio"). Marketplaces só podem ser
     * acrescentados: cada novo ganha sua jornada. Retorna 'NOT_COMPLETED', 'MARKETPLACE_REMOVED' ou 'OK'.
     */
    async updateAnswers(userId: UserId, answers: DiagnosticAnswers) {
      return db.$transaction(async (tx) => {
        const business = await tx.business.findUnique({ where: { userId }, select: { id: true } });
        const updated = await tx.entrepreneurProfile.updateMany({
          where: { userId, completedAt: { not: null } },
          data: answers,
        });
        if (updated.count === 0 || !business) return 'NOT_COMPLETED' as const;
        const existing = await tx.journey.findMany({
          where: { userId },
          select: { marketplace: true },
        });
        const removed = existing.some((j) => !answers.marketplaces.includes(j.marketplace));
        if (removed) throw new MarketplaceRemovedError();
        await createJourneys(tx, userId, business.id, answers.marketplaces);
        return 'OK' as const;
      });
    },
  };
}

/** Lançado dentro da transação para desfazer a alteração do perfil. */
export class MarketplaceRemovedError extends Error {}
