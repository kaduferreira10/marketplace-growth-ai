import {
  describeProposal,
  messageMetadataSchema,
  type MessageMetadata,
  type ProposalPayload,
} from '@mgai/shared';
import type { Prisma } from '../../generated/prisma/client';
import { AppError } from '../../lib/errors';
import type { Database } from '../../lib/prisma';
import { NotFoundError, type UserId } from '../../lib/user-scope';
import { createBusinessRepository } from '../business/repository';
import { createBusinessService } from '../business/service';
import { createMemoryService } from '../memory/service';
import { createPlanService } from '../plan/service';
import { createProductService } from '../products/service';
import { createSupplierService } from '../suppliers/service';
import { createTaskService } from '../tasks/service';

/** Metadata gravada é validada na leitura: formato desconhecido = sem propostas. */
export const parseMetadata = (value: unknown): MessageMetadata =>
  messageMetadataSchema.safeParse(value ?? {}).data ?? { proposals: [] };

/**
 * Confirmação de propostas do estrategista (RN-05.6). Ao confirmar, os dados passam pelos
 * mesmos serviços (e regras) dos cadastros feitos à mão.
 */
export function createProposalService(db: Database) {
  const business = createBusinessService(createBusinessRepository(db));
  const products = createProductService(db);
  const suppliers = createSupplierService(db);
  const plan = createPlanService(db);
  const tasks = createTaskService(db);
  const memory = createMemoryService(db);

  async function apply(userId: UserId, p: ProposalPayload) {
    switch (p.type) {
      case 'UPDATE_BUSINESS':
        return business.update(userId, p.data);
      case 'CREATE_PRODUCT':
        return products.create(userId, p.data);
      case 'CREATE_SUPPLIER':
        return suppliers.create(userId, p.data);
      case 'CREATE_PLAN_ITEM':
        return plan.create(userId, p.data);
      case 'CREATE_TASK':
        return tasks.create(userId, p.data, 'AI');
      case 'ADD_FACT':
        return memory.addFact(userId, p.data.text);
    }
  }

  /**
   * Muda o status com a mensagem travada (FOR UPDATE): duas confirmações simultâneas não
   * aplicam a mesma proposta duas vezes. Devolve a proposta como estava antes.
   */
  async function setStatus(
    userId: UserId,
    messageId: string,
    proposalId: string,
    to: 'PENDING' | 'ACCEPTED' | 'REJECTED',
    from: 'PENDING' | 'ACCEPTED',
  ) {
    return db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ metadata: unknown }[]>`
        SELECT metadata FROM "Message"
        WHERE id = ${messageId} AND "userId" = ${userId} AND role = 'ASSISTANT'
        FOR UPDATE`;
      if (rows.length === 0) throw new NotFoundError();
      const metadata = parseMetadata(rows[0]!.metadata);
      const proposal = metadata.proposals.find((p) => p.id === proposalId);
      if (!proposal) throw new NotFoundError();
      if (proposal.status !== from) {
        throw new AppError(409, 'PROPOSAL_ALREADY_RESOLVED', 'Esta sugestão já foi respondida.');
      }
      const next: MessageMetadata = {
        ...metadata,
        proposals: metadata.proposals.map((p) =>
          p.id === proposalId
            ? { ...p, status: to, resolvedAt: to === 'PENDING' ? null : new Date().toISOString() }
            : p,
        ),
      };
      await tx.message.updateMany({
        where: { id: messageId, userId },
        data: { metadata: next as unknown as Prisma.InputJsonValue },
      });
      return proposal;
    });
  }

  return {
    async accept(userId: UserId, messageId: string, proposalId: string) {
      const proposal = await setStatus(userId, messageId, proposalId, 'ACCEPTED', 'PENDING');
      try {
        await apply(userId, proposal.payload);
      } catch (err) {
        // Não aplicou (ex.: regra de negócio): volta a pendente para o usuário tentar de novo.
        await setStatus(userId, messageId, proposalId, 'PENDING', 'ACCEPTED');
        throw err;
      }
      await db.activityLog.create({
        data: {
          userId,
          type: 'AI_PROPOSAL_ACCEPTED',
          entityType: 'Message',
          entityId: messageId,
          summary: `Sugestão do estrategista aceita: ${describeProposal(proposal.payload)}.`,
        },
      });
    },

    async reject(userId: UserId, messageId: string, proposalId: string) {
      await setStatus(userId, messageId, proposalId, 'REJECTED', 'PENDING');
    },
  };
}
