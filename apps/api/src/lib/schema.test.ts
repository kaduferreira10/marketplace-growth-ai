import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDb, createTestUser, resetData } from '../test/db';

const db = createTestDb();

beforeEach(() => resetData(db));
afterAll(() => db.$disconnect());

const EXPECTED_TABLES = [
  'Account',
  'ActivityLog',
  'AiUsage',
  'Business',
  'Conversation',
  'EntrepreneurProfile',
  'FeeProfile',
  'Journey',
  'Listing',
  'Message',
  'PlanItem',
  'Product',
  'Session',
  'Subscription',
  'Supplier',
  'Task',
  'User',
  'Verification',
];

describe('schema do banco', () => {
  it('as migrations criam todas as tabelas previstas (MVP + Better Auth)', async () => {
    const rows = await db.$queryRaw<{ tablename: string }[]>`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
      ORDER BY tablename`;
    expect(rows.map((r) => r.tablename)).toEqual(EXPECTED_TABLES);
  });

  it('permite uma única jornada por marketplace em cada negócio', async () => {
    const { userId, businessId } = await createTestUser(db, 'jornada');
    const data = { userId, businessId, templateKey: 'shopee', templateVersion: 1 };
    await db.journey.create({ data: { ...data, marketplace: 'SHOPEE' } });
    await db.journey.create({ data: { ...data, marketplace: 'MERCADO_LIVRE' } });
    await expect(db.journey.create({ data: { ...data, marketplace: 'SHOPEE' } })).rejects.toThrow();
  });

  it('permite um único negócio por usuário', async () => {
    const { userId } = await createTestUser(db, 'negocio');
    await expect(db.business.create({ data: { userId, name: 'Segundo' } })).rejects.toThrow();
  });

  it('excluir o usuário remove todos os seus dados (LGPD)', async () => {
    const a = await createTestUser(db, 'a');
    const b = await createTestUser(db, 'b');
    for (const { userId, businessId } of [a, b]) {
      const journey = await db.journey.create({
        data: {
          userId,
          businessId,
          marketplace: 'SHOPEE',
          templateKey: 'shopee',
          templateVersion: 1,
        },
      });
      await db.task.create({
        data: {
          userId,
          journeyId: journey.id,
          phase: 'DISCOVERY',
          title: 'Tarefa',
          source: 'TEMPLATE',
        },
      });
      const supplier = await db.supplier.create({
        data: { userId, businessId, name: 'Fornecedor' },
      });
      const product = await db.product.create({
        data: { userId, businessId, supplierId: supplier.id, name: 'Produto', costCents: 1000 },
      });
      await db.listing.create({
        data: {
          userId,
          productId: product.id,
          marketplace: 'SHOPEE',
          title: 'T',
          description: 'D',
        },
      });
      const conversation = await db.conversation.create({
        data: { userId, businessId, title: 'Conversa' },
      });
      await db.message.create({
        data: { userId, conversationId: conversation.id, role: 'USER', content: 'Olá' },
      });
      await db.subscription.create({ data: { userId } });
    }

    await db.user.delete({ where: { id: a.userId } });

    for (const model of [
      'business',
      'journey',
      'task',
      'supplier',
      'product',
      'listing',
      'conversation',
      'message',
      'subscription',
    ] as const) {
      // @ts-expect-error -- acesso dinâmico ao delegate apenas para contagem no teste
      expect(await db[model].count({ where: { userId: a.userId } })).toBe(0);
      // @ts-expect-error -- idem
      expect(await db[model].count({ where: { userId: b.userId } })).toBe(1);
    }
  });

  it('excluir um fornecedor mantém o produto, apenas sem vínculo', async () => {
    const { userId, businessId } = await createTestUser(db, 'fornecedor');
    const supplier = await db.supplier.create({ data: { userId, businessId, name: 'F' } });
    const product = await db.product.create({
      data: { userId, businessId, supplierId: supplier.id, name: 'P' },
    });
    await db.supplier.delete({ where: { id: supplier.id } });
    const after = await db.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(after.supplierId).toBeNull();
  });
});
