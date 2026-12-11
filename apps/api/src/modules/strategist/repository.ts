import type { MessageMetadata } from '@mgai/shared';
import type { Prisma } from '../../generated/prisma/client';
import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

export const DEFAULT_CONVERSATION_TITLE = 'Nova conversa';

const messageFields = {
  id: true,
  role: true,
  content: true,
  metadata: true,
  createdAt: true,
} as const;

export function createStrategistRepository(db: Database) {
  return {
    async list(userId: UserId) {
      return db.conversation.findMany({
        where: { userId, kind: 'STRATEGIST' },
        select: { id: true, title: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      });
    },
    async find(userId: UserId, id: string) {
      return db.conversation.findFirst({
        where: { ...ownedBy(userId, id), kind: 'STRATEGIST' },
        select: {
          id: true,
          title: true,
          messages: { where: { userId }, select: messageFields, orderBy: { createdAt: 'asc' } },
        },
      });
    },
    /** Últimas mensagens, da mais antiga para a mais recente (histórico enviado à IA). */
    async recentMessages(userId: UserId, conversationId: string, take: number) {
      const rows = await db.message.findMany({
        where: { userId, conversationId },
        select: { role: true, content: true },
        orderBy: { createdAt: 'desc' },
        take,
      });
      return rows.reverse();
    },
    async create(userId: UserId, businessId: string) {
      return db.conversation.create({
        data: { userId, businessId, title: DEFAULT_CONVERSATION_TITLE },
        select: { id: true, title: true, updatedAt: true },
      });
    },
    async remove(userId: UserId, id: string) {
      return db.conversation.deleteMany({ where: { ...ownedBy(userId, id), kind: 'STRATEGIST' } });
    },
    /** Grava a mensagem; a primeira do usuário vira o título da conversa. */
    async addMessage(
      userId: UserId,
      conversationId: string,
      role: 'USER' | 'ASSISTANT',
      content: string,
      metadata?: MessageMetadata,
    ) {
      return db.$transaction(async (tx) => {
        const message = await tx.message.create({
          data: {
            userId,
            conversationId,
            role,
            content,
            metadata: metadata as unknown as Prisma.InputJsonValue | undefined,
          },
          select: messageFields,
        });
        await tx.conversation.updateMany({
          where: ownedBy(userId, conversationId),
          data: { updatedAt: new Date() },
        });
        if (role === 'USER') {
          await tx.conversation.updateMany({
            where: { ...ownedBy(userId, conversationId), title: DEFAULT_CONVERSATION_TITLE },
            data: { title: content.replace(/\s+/g, ' ').trim().slice(0, 60) },
          });
        }
        return message;
      });
    },

    async summaryState(userId: UserId, conversationId: string) {
      return db.conversation.findFirst({
        where: ownedBy(userId, conversationId),
        select: { summary: true, summaryUpToMessageId: true },
      });
    },

    /** Mensagens depois do ponto já resumido (todas, se ainda não há resumo). */
    async messagesAfter(userId: UserId, conversationId: string, afterId: string | null) {
      const cutoff = afterId
        ? await db.message.findFirst({
            where: { id: afterId, userId },
            select: { createdAt: true },
          })
        : null;
      return db.message.findMany({
        where: {
          userId,
          conversationId,
          ...(cutoff ? { createdAt: { gt: cutoff.createdAt } } : {}),
        },
        select: { id: true, role: true, content: true },
        orderBy: { createdAt: 'asc' },
      });
    },

    async saveSummary(userId: UserId, conversationId: string, summary: string, upToId: string) {
      return db.conversation.updateMany({
        where: ownedBy(userId, conversationId),
        data: { summary, summaryUpToMessageId: upToId },
      });
    },

    /** Análise inicial: primeira mensagem da conversa de tipo ONBOARDING (RN-02.3). */
    async findOnboardingMessage(userId: UserId) {
      return db.message.findFirst({
        where: { userId, conversation: { userId, kind: 'ONBOARDING' } },
        select: { id: true, metadata: true },
        orderBy: { createdAt: 'asc' },
      });
    },

    /** Grava a análise; se outra requisição gravou antes, mantém a existente. */
    async saveOnboarding(
      userId: UserId,
      businessId: string,
      content: string,
      metadata: MessageMetadata,
    ) {
      return db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Business" WHERE "userId" = ${userId} FOR UPDATE`;
        const existing = await tx.conversation.findFirst({
          where: { userId, kind: 'ONBOARDING' },
          select: { id: true },
        });
        if (existing) return false;
        await tx.conversation.create({
          data: {
            userId,
            businessId,
            kind: 'ONBOARDING',
            title: 'Análise inicial',
            messages: {
              create: {
                userId,
                role: 'ASSISTANT',
                content,
                metadata: metadata as unknown as Prisma.InputJsonValue,
              },
            },
          },
        });
        return true;
      });
    },
  };
}
