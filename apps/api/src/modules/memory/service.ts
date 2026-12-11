import { randomUUID } from 'node:crypto';
import { businessMemorySchema, MAX_MEMORY_FACTS, type BusinessMemory } from '@mgai/shared';
import type { Prisma } from '../../generated/prisma/client';
import { AppError } from '../../lib/errors';
import type { Database } from '../../lib/prisma';
import { NotFoundError, type UserId } from '../../lib/user-scope';

/** JSON gravado é validado na leitura: formato desconhecido vira memória vazia. */
export const parseMemory = (value: unknown): BusinessMemory =>
  businessMemorySchema.safeParse(value).data ?? { facts: [] };

/**
 * Fatos consolidados do negócio (RN-06): alterados só pelo usuário, diretamente ou ao
 * confirmar uma proposta do estrategista. Cada alteração trava a linha do negócio para que
 * duas edições simultâneas não se sobrescrevam.
 */
export function createMemoryService(db: Database) {
  async function change(userId: UserId, edit: (memory: BusinessMemory) => BusinessMemory) {
    return db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ memory: unknown }[]>`
        SELECT memory FROM "Business" WHERE "userId" = ${userId} FOR UPDATE`;
      if (rows.length === 0) {
        throw new AppError(409, 'DIAGNOSTIC_REQUIRED', 'Conclua o diagnóstico inicial primeiro.');
      }
      const next = edit(parseMemory(rows[0]!.memory));
      await tx.business.updateMany({
        where: { userId },
        data: { memory: next as unknown as Prisma.InputJsonValue, memoryUpdatedAt: new Date() },
      });
      return next;
    });
  }

  return {
    async get(userId: UserId) {
      const business = await db.business.findUnique({
        where: { userId },
        select: { memory: true, memoryUpdatedAt: true },
      });
      if (!business) throw new NotFoundError();
      return {
        facts: parseMemory(business.memory).facts,
        updatedAt: business.memoryUpdatedAt?.toISOString() ?? null,
      };
    },

    async addFact(userId: UserId, text: string) {
      const id = randomUUID();
      await change(userId, (m) => {
        if (m.facts.length >= MAX_MEMORY_FACTS) {
          throw new AppError(
            409,
            'MEMORY_FULL',
            `A memória aceita até ${MAX_MEMORY_FACTS} fatos. Exclua algum antes de adicionar.`,
          );
        }
        return { facts: [...m.facts, { id, text }] };
      });
      return { id, text };
    },

    async updateFact(userId: UserId, id: string, text: string) {
      await change(userId, (m) => {
        if (!m.facts.some((f) => f.id === id)) throw new NotFoundError();
        return { facts: m.facts.map((f) => (f.id === id ? { id, text } : f)) };
      });
      return { id, text };
    },

    async removeFact(userId: UserId, id: string) {
      await change(userId, (m) => {
        if (!m.facts.some((f) => f.id === id)) throw new NotFoundError();
        return { facts: m.facts.filter((f) => f.id !== id) };
      });
    },
  };
}
