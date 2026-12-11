import type { Database } from '../../lib/prisma';
import { ownedBy, type UserId } from '../../lib/user-scope';

export const DEFAULT_CONVERSATION_TITLE = 'Nova conversa';

const messageFields = { id: true, role: true, content: true, createdAt: true } as const;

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
    ) {
      return db.$transaction(async (tx) => {
        const message = await tx.message.create({
          data: { userId, conversationId, role, content },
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
  };
}
